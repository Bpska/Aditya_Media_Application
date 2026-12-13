import 'package:dio/dio.dart';

import '../../core/network/dio_client.dart';
import '../../core/storage/token_storage.dart';
import '../models/user_model.dart';

class AuthRepository {
  AuthRepository(this._client, this._tokens);
  final DioClient _client;
  final TokenStorage _tokens;

  /// Requests an OTP and returns the dynamic OTP digit count plus devCode in dev mode.
  Future<({String? devCode, int otpLength})> requestOtp(String phone) async {
    try {
      final res = await _client.dio.post(
        '/auth/otp/request',
        data: {'phone': phone},
        options: _noAuth(),
      );
      final data = DioClient.unwrap(res) as Map<String, dynamic>;
      final devCode = data['devCode'] as String?;
      final length = (data['otpLength'] as int?) ?? (devCode?.length ?? 6);
      return (devCode: devCode, otpLength: length.clamp(4, 6));
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  Future<UserModel> verifyOtp(String phone, String code) async {
    try {
      final res = await _client.dio.post(
        '/auth/otp/verify',
        data: {'phone': phone, 'code': code},
        options: _noAuth(),
      );
      final data = DioClient.unwrap(res) as Map<String, dynamic>;
      await _tokens.save(
        access: data['accessToken'] as String,
        refresh: data['refreshToken'] as String,
      );
      try {
        final profile = await _client.dio.get('/users/me');
        return UserModel.fromJson(
          DioClient.unwrap(profile) as Map<String, dynamic>,
        );
      } catch (_) {
        return UserModel.fromJson(data['user'] as Map<String, dynamic>);
      }
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  /// Direct Gmail / Email + Password sign-in (`POST /auth/login`).
  Future<UserModel> loginWithEmail(String email, String password) async {
    try {
      final res = await _client.dio.post(
        '/auth/login',
        data: {'email': email.trim().toLowerCase(), 'password': password},
        options: _noAuth(),
      );
      final data = DioClient.unwrap(res) as Map<String, dynamic>;
      await _tokens.save(
        access: data['accessToken'] as String,
        refresh: data['refreshToken'] as String,
      );
      try {
        final profile = await _client.dio.get('/users/me');
        return UserModel.fromJson(
          DioClient.unwrap(profile) as Map<String, dynamic>,
        );
      } catch (_) {
        return UserModel.fromJson(data['user'] as Map<String, dynamic>);
      }
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  Future<void> logout() async {
    try {
      await _client.dio.post('/auth/logout');
    } catch (_) {
      /* ignore */
    } finally {
      await _tokens.clear();
    }
  }

  Future<bool> hasSession() async => (await _tokens.accessToken) != null;

  Options _noAuth() => Options(headers: {'no-auth': true});
}
