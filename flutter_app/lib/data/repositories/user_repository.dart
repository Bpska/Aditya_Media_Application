import '../../core/network/dio_client.dart';
import '../models/user_model.dart';
import '../models/short_model.dart';

class UserRepository {
  UserRepository(this._client);
  final DioClient _client;

  Future<List<Map<String, dynamic>>> recentActivity() async {
    try {
      final response = await _client.dio.get('/users/me/recent-activity');
      return (DioClient.unwrap(response) as List).cast<Map<String, dynamic>>();
    } catch (error) {
      throw DioClient.toApiException(error);
    }
  }

  Future<UserModel> me() async {
    try {
      final res = await _client.dio.get('/users/me');
      return UserModel.fromJson(DioClient.unwrap(res) as Map<String, dynamic>);
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  Future<UserModel> updateMyRasi(String rasi) async {
    try {
      final res = await _client.dio.patch('/users/me', data: {'myRasi': rasi});
      return UserModel.fromJson(DioClient.unwrap(res) as Map<String, dynamic>);
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  /// Partial update for Profile & Settings rows (digital wellbeing / app
  /// settings). Only non-null fields are sent.
  Future<UserModel> updatePreferences({
    String? name,
    String? gender,
    String? email,
    String? language,
    bool? nightModeEnabled,
    bool? darkThemeEnabled,
    bool? notificationsEnabled,
  }) async {
    final data = <String, dynamic>{
      'name': ?name,
      'gender': ?gender,
      'email': ?email,
      'languagePref': ?language,
      'nightModeEnabled': ?nightModeEnabled,
      'darkThemeEnabled': ?darkThemeEnabled,
      'notificationsEnabled': ?notificationsEnabled,
    };
    try {
      final res = await _client.dio.patch('/users/me', data: data);
      return UserModel.fromJson(DioClient.unwrap(res) as Map<String, dynamic>);
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  Future<void> setInitialPassword(String password) async {
    try {
      await _client.dio.post(
        '/users/me/password/setup',
        data: {'newPassword': password},
      );
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  Future<List<TroupeModel>> followedTroupes() async {
    try {
      final response = await _client.dio.get('/users/me/followed-troupes');
      return (DioClient.unwrap(response) as List)
          .map((row) => TroupeModel.fromJson(row as Map<String, dynamic>))
          .toList();
    } catch (error) {
      throw DioClient.toApiException(error);
    }
  }

  Future<Map<String, dynamic>> requestPhoneChange(String phone) async {
    try {
      final res = await _client.dio.post(
        '/auth/phone/change/request',
        data: {'phone': phone},
      );
      return DioClient.unwrap(res) as Map<String, dynamic>;
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  Future<void> verifyPhoneChange(String phone, String code) async {
    try {
      await _client.dio.post(
        '/auth/phone/change/verify',
        data: {'phone': phone, 'code': code},
      );
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  Future<void> deleteAccount() async {
    try {
      await _client.dio.delete('/users/me');
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }
}
