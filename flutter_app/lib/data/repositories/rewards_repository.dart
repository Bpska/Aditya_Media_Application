import '../../core/network/dio_client.dart';
import '../models/rewards_model.dart';

class RewardsRepository {
  RewardsRepository(this._client);
  final DioClient _client;

  Future<StreakModel> streak() async {
    try {
      final res = await _client.dio.get('/engagement/streak');
      return StreakModel.fromJson(
        DioClient.unwrap(res) as Map<String, dynamic>,
      );
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  /// Returns points earned (0 if already checked in today).
  Future<int> checkIn() async {
    try {
      final res = await _client.dio.post('/engagement/check-in');
      final data = DioClient.unwrap(res) as Map<String, dynamic>;
      return (data['earned'] as int?) ?? 0;
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  Future<ReferralModel> referral() async {
    try {
      final res = await _client.dio.get('/referral/me');
      return ReferralModel.fromJson(
        DioClient.unwrap(res) as Map<String, dynamic>,
      );
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  /// Returns welcome points earned.
  Future<int> applyCode(String code) async {
    try {
      final res = await _client.dio.post(
        '/referral/apply',
        data: {'code': code},
      );
      final data = DioClient.unwrap(res) as Map<String, dynamic>;
      return (data['earned'] as int?) ?? 0;
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  Future<List<Map<String, dynamic>>> rewardsCatalog() async {
    try {
      final res = await _client.dio.get('/engagement/rewards');
      return ((DioClient.unwrap(res) as List?) ?? [])
          .cast<Map<String, dynamic>>();
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  Future<List<Map<String, dynamic>>> myRedemptions() async {
    try {
      final res = await _client.dio.get('/engagement/rewards/me');
      return ((DioClient.unwrap(res) as List?) ?? [])
          .cast<Map<String, dynamic>>();
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  Future<int> redeem(String rewardId) async {
    try {
      final res = await _client.dio.post('/engagement/rewards/$rewardId/redeem');
      final data = DioClient.unwrap(res) as Map<String, dynamic>;
      return (data['remainingPoints'] as int?) ?? 0;
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }
}
