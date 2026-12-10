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
  bool _refreshing = false;

  Interceptor _authInterceptor() {
    return InterceptorsWrapper(
      onRequest: (options, handler) async {
        final token = await _tokens.accessToken;
        if (token != null && !options.headers.containsKey('no-auth')) {
          options.headers['Authorization'] = 'Bearer $token';
        }
        options.headers.remove('no-auth');
        handler.next(options);
      },
      onError: (e, handler) async {
        final is401 = e.response?.statusCode == 401;
        final isRefreshCall = e.requestOptions.path.contains('/auth/refresh');
        if (is401 && !isRefreshCall && !_refreshing) {
          final refreshed = await _tryRefresh();
          if (refreshed) {
            try {
              final clone = await _retry(e.requestOptions);
              return handler.resolve(clone);
            } catch (_) {
              /* fall through */
            }
          } else {
            await onLogout?.call();
          }
        }
        handler.next(e);
      },
    );
  }

  Future<bool> _tryRefresh() async {
    _refreshing = true;
    try {
      final refresh = await _tokens.refreshToken;
      if (refresh == null) return false;
      final res = await Dio(BaseOptions(baseUrl: Env.apiBaseUrl))
          .post('/auth/refresh', data: {'refreshToken': refresh});
      final data = res.data['data'] as Map<String, dynamic>;
      await _tokens.save(
        access: data['accessToken'] as String,
        refresh: data['refreshToken'] as String,
      );
      return true;
    } catch (_) {
      return false;
    } finally {
      _refreshing = false;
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
        headers: {...req.headers, 'Authorization': 'Bearer $token'},
      ),
    );
  }

  /// Unwraps { success, data } and maps errors to [ApiException].
  static dynamic unwrap(Response res) =>
      res.data is Map ? res.data['data'] : res.data;

  static ApiException toApiException(Object error) {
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
