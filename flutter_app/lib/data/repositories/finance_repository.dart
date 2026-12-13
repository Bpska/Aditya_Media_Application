import '../../core/network/dio_client.dart';

class FinanceRepository {
  FinanceRepository(this._client);
  final DioClient _client;

  Future<List<Map<String, dynamic>>> activePlans() async {
    final res = await _client.dio.get<Map<String, dynamic>>('/finance/plans');
    final raw = DioClient.unwrap(res) as List<dynamic>? ?? [];
    return raw.whereType<Map<String, dynamic>>().toList();
  }

  Future<Map<String, dynamic>?> mySubscription() async {
    final res = await _client.dio.get<Map<String, dynamic>>(
      '/finance/my-subscription',
    );
    return DioClient.unwrap(res) as Map<String, dynamic>?;
  }

  Future<void> subscribe(String planId) async {
    try {
      await _client.dio.post<Map<String, dynamic>>(
        '/finance/subscribe',
        data: {'planId': planId},
      );
    } catch (error) {
      throw DioClient.toApiException(error);
    }
  }
}
