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
    dio.interceptors.add(_authInterceptor());
  }

  late final Dio dio;
  final TokenStorage _tokens;
  final Future<void> Function()? onLogout;
  Future<bool>? _refreshInFlight;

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
