import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

import '../../core/network/api_exception.dart';

import '../../core/network/dio_client.dart';
import '../../core/storage/token_storage.dart';
import '../models/user_model.dart';

class AuthRepository {
  AuthRepository(this._client, this._tokens);
  final DioClient _client;
  final TokenStorage _tokens;

  /// Requests an OTP (via WhatsApp by default) and returns the dynamic OTP digit count plus devCode in dev mode.
  Future<({String? devCode, int otpLength})> requestOtp(
    String phone, {
    String channel = 'whatsapp',
  }) async {
    try {
      final res = await _client.dio.post(
        '/auth/otp/request',
        data: {'phone': phone, 'channel': channel},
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

  Future<UserModel> verifyOtp(
    String phone,
    String code, {
    String? name,
    String? email,
    String? gender,
    String? password,
  }) async {
    try {
      final androidId = await _androidId();
      final res = await _client.dio.post(
        '/auth/otp/verify',
        data: {
          'phone': phone,
          'code': code,
          'androidId': ?androidId,
          if (name != null && name.trim().isNotEmpty) 'name': name.trim(),
          if (email != null && email.trim().isNotEmpty)
            'email': email.trim().toLowerCase(),
          if (gender != null && gender.trim().isNotEmpty)
            'gender': gender.trim().toLowerCase(),
          if (password != null && password.isNotEmpty) 'password': password,
        },
        options: _noAuth(),
      );
      return await _storeLogin(DioClient.unwrap(res) as Map<String, dynamic>);
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  /// Direct Gmail / Email + Password sign-in (`POST /auth/login`).
  Future<UserModel> loginWithEmail(String email, String password) async {
    try {
      final androidId = await _androidId();
      final res = await _client.dio.post(
        '/auth/login',
        data: {
          'email': email.trim().toLowerCase(),
          'password': password,
          'androidId': ?androidId,
        },
        options: _noAuth(),
      );
      final data = DioClient.unwrap(res) as Map<String, dynamic>;
      if (data['mfaRequired'] == true) {
        throw ApiException('Complete staff sign-in in the admin panel.');
      }
      return await _storeLogin(data);
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  Future<UserModel> _storeLogin(Map<String, dynamic> data) async {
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

  Future<void> linkCurrentAndroidDevice() async {
    final id = await _androidId();
    if (id == null) return;
    try {
      await _client.dio.put('/auth/android-device', data: {'androidId': id});
    } catch (error) {
      throw DioClient.toApiException(error);
    }
  }

  Future<void> clearSession() => _tokens.clear();

  Future<bool> hasSession() async => (await _tokens.accessToken) != null;

  Future<String?> _androidId() async {
    if (kIsWeb || defaultTargetPlatform != TargetPlatform.android) return null;
    final id = await const MethodChannel('aditya_media/device')
        .invokeMethod<String>('androidId');
    if (id == null || !RegExp(r'^[a-fA-F0-9]{1,16}$').hasMatch(id)) {
      throw ApiException(
        'Could not identify this Android device. Please restart the app and try again.',
      );
    }
    return id;
  }

  Options _noAuth() => Options(headers: {'no-auth': true});
}
