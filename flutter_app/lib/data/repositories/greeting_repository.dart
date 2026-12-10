import '../../core/network/dio_client.dart';

class GreetingRepository {
  GreetingRepository(this._client);
  final DioClient _client;

  Future<List<Map<String, dynamic>>> activeTemplates() async {
    final res = await _client.dio.get<Map<String, dynamic>>('/engagement/greetings');
    final raw = DioClient.unwrap(res) as List<dynamic>? ?? [];
    return raw.whereType<Map<String, dynamic>>().toList();
  }
}
