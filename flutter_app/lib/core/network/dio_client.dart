import 'dart:async';
import 'dart:math';

import 'package:dio/dio.dart';

import '../config/env.dart';
import '../storage/token_storage.dart';
import 'api_exception.dart';

/// Builds a configured Dio with auth + refresh.
/// The backend wraps every response as { success, data } — [unwrap] returns `data`.
class DioClient {
  DioClient(this._tokens, {this.onLogout}) {
    dio = Dio(
      BaseOptions(
        baseUrl: Env.apiBaseUrl,
        connectTimeout: Env.connectTimeout,
        receiveTimeout: Env.receiveTimeout,
        headers: {'content-type': 'application/json'},
      ),
    );
    dio.interceptors.add(_dedupAndCacheInterceptor());
    dio.interceptors.add(_authInterceptor());
    dio.interceptors.add(_backoffRetryInterceptor());
  }

  late final Dio dio;
  final TokenStorage _tokens;
  final Future<void> Function()? onLogout;
  Future<bool>? _refreshInFlight;
  final Map<String, Completer<Response<dynamic>>> _inFlightGets = {};
  final Map<String, ({DateTime expiresAt, Response<dynamic> response})>
  _getCache = {};
  static final Random _jitterRng = Random();

  /// Deduplicates concurrent identical GET calls (#4) & caches GET responses
  /// briefly in memory (#1) while invalidating cache on any write request.
  Interceptor _dedupAndCacheInterceptor() {
    return InterceptorsWrapper(
      onRequest: (options, handler) async {
        final method = options.method.toUpperCase();
        if (method != 'GET') {
          _getCache.clear();
          return handler.next(options);
        }
        if (options.extra['bypassDedup'] == true) {
          return handler.next(options);
        }
        final key = options.uri.toString();
        final cached = _getCache[key];
        if (cached != null && DateTime.now().isBefore(cached.expiresAt)) {
          return handler.resolve(cached.response);
        }
        final pending = _inFlightGets[key];
        if (pending != null) {
          try {
            return handler.resolve(await pending.future);
          } on DioException catch (e) {
            return handler.reject(e);
          }
        }
        final completer = Completer<Response<dynamic>>();
        _inFlightGets[key] = completer;
        options.extra['_dedupKey'] = key;
        return handler.next(options);
      },
      onResponse: (response, handler) {
        final dedupKey = response.requestOptions.extra['_dedupKey'] as String?;
        if (dedupKey != null) {
          final completer = _inFlightGets.remove(dedupKey);
          if (completer != null && !completer.isCompleted) {
            completer.complete(response);
          }
        }
        if (response.requestOptions.method.toUpperCase() == 'GET' &&
            response.statusCode == 200) {
          final key = response.requestOptions.uri.toString();
          _getCache[key] = (
            expiresAt: DateTime.now().add(const Duration(seconds: 3)),
            response: response,
          );
          if (_getCache.length > 120) {
            _getCache.remove(_getCache.keys.first);
          }
        }
        handler.next(response);
      },
      onError: (error, handler) {
        final dedupKey = error.requestOptions.extra['_dedupKey'] as String?;
        if (dedupKey != null) {
          final completer = _inFlightGets.remove(dedupKey);
          if (completer != null && !completer.isCompleted) {
            completer.completeError(error);
          }
        }
        handler.next(error);
      },
    );
  }

  /// Retries idempotent GET requests with exponential backoff + jitter (#23)
  /// on transient network timeouts or 502/503/504 errors.
  Interceptor _backoffRetryInterceptor() {
    return InterceptorsWrapper(
      onError: (error, handler) async {
        final req = error.requestOptions;
        if (req.method.toUpperCase() != 'GET') {
          return handler.next(error);
        }
        final status = error.response?.statusCode;
        final transient =
            error.type == DioExceptionType.connectionTimeout ||
            error.type == DioExceptionType.receiveTimeout ||
            error.type == DioExceptionType.connectionError ||
            status == 502 ||
            status == 503 ||
            status == 504;
        final attempt = (req.extra['retryAttempt'] as int?) ?? 0;
        if (!transient || attempt >= 2) {
          return handler.next(error);
        }
        final baseMs = 250 * (1 << attempt);
        final jitterMs = _jitterRng.nextInt(120);
        await Future<void>.delayed(Duration(milliseconds: baseMs + jitterMs));
        try {
          final retried = await dio.request<dynamic>(
            req.path,
            data: req.data,
            queryParameters: req.queryParameters,
            options: Options(
              method: req.method,
              headers: req.headers,
              extra: {
                ...req.extra,
                'retryAttempt': attempt + 1,
                'bypassDedup': true,
              },
            ),
          );
          return handler.resolve(retried);
        } on DioException catch (e) {
          return handler.next(e);
        }
      },
    );
  }

  Interceptor _authInterceptor() {
    return InterceptorsWrapper(
      onRequest: (options, handler) async {
        final publicRequest = options.headers.containsKey('no-auth');
        if (publicRequest) {
          options.extra['skipRefresh'] = true;
        } else if (await _tokens.accessToken case final token?) {
          options.headers['Authorization'] = 'Bearer $token';
        }
        options.headers.remove('no-auth');
        handler.next(options);
      },
      onError: (error, handler) async {
        final request = error.requestOptions;
        if (error.response?.statusCode == 401 &&
            request.extra['skipRefresh'] != true &&
            request.headers['Authorization'] != null) {
          final current = await _tokens.accessToken;
          final tokenChanged =
              current != null &&
              request.headers['Authorization'] != 'Bearer $current';
          if (tokenChanged || await _refreshOnce()) {
            try {
              return handler.resolve(await _retry(request));
            } on DioException catch (retryError) {
              return handler.next(retryError);
            }
          }
        }
        handler.next(error);
      },
    );
  }

  Future<bool> _refreshOnce() async {
    if (_refreshInFlight case final current?) return current;
    final exchange = _tryRefresh();
    _refreshInFlight = exchange;
    try {
      return await exchange;
    } finally {
      _refreshInFlight = null;
    }
  }

  Future<bool> _tryRefresh() async {
    final refresh = await _tokens.refreshToken;
    if (refresh == null) return false;
    try {
      final res = await Dio(
        BaseOptions(
          baseUrl: Env.apiBaseUrl,
          connectTimeout: Env.connectTimeout,
          receiveTimeout: Env.receiveTimeout,
        ),
      ).post('/auth/refresh', data: {'refreshToken': refresh});
      final data = res.data['data'] as Map<String, dynamic>;
      if (await _tokens.refreshToken != refresh) return false;
      await _tokens.save(
        access: data['accessToken'] as String,
        refresh: data['refreshToken'] as String,
      );
      return true;
    } on DioException catch (error) {
      if (error.response?.statusCode == 401 &&
          await _tokens.refreshToken == refresh) {
        await _tokens.clear();
        await onLogout?.call();
      }
      return false;
    }
  }

  Future<Response<dynamic>> _retry(RequestOptions req) async {
    final token = await _tokens.accessToken;
    return dio.request(
      req.path,
      data: req.data,
      queryParameters: req.queryParameters,
      options: Options(
        method: req.method,
        extra: {...req.extra, 'skipRefresh': true},
        headers: {...req.headers, 'Authorization': 'Bearer $token'},
      ),
    );
  }

  /// Unwraps { success, data } and maps errors to [ApiException].
  static dynamic unwrap(Response res) =>
      res.data is Map ? res.data['data'] : res.data;

  static ApiException toApiException(Object error) {
    if (error is ApiException) return error;
    if (error is DioException) {
      final code = error.response?.statusCode;
      final body = error.response?.data;
      String message = 'Something went wrong. Please try again.';
      if (body is Map &&
          body['error'] is Map &&
          body['error']['message'] != null) {
        final m = body['error']['message'];
        message = m is List ? m.join(', ') : m.toString();
      } else if (error.type == DioExceptionType.connectionTimeout ||
          error.type == DioExceptionType.connectionError) {
        message = 'Cannot reach the server. Check your connection.';
      }
      return ApiException(message, statusCode: code);
    }
    return ApiException(error.toString());
  }
}
