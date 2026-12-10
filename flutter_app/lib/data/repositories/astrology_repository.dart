import '../../core/network/dio_client.dart';
import '../models/rasi_model.dart';
import '../models/panchang_model.dart';

class AstrologyRepository {
  AstrologyRepository(this._client);
  final DioClient _client;

  Future<PanchangModel> panchangToday() async {
    try {
      final res = await _client.dio.get('/astrology/panchang/today');
      final data = DioClient.unwrap(res);
      return PanchangModel.fromJson(data as Map<String, dynamic>?);
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  Future<List<RasiModel>> today({String lang = 'od'}) async {
    try {
      final res = await _client.dio.get(
        '/astrology/today',
        queryParameters: {'lang': lang},
      );
      final data = DioClient.unwrap(res);
      final list = (data as List?) ?? [];
      return list
          .map((e) => RasiModel.fromJson(e as Map<String, dynamic>))
          .toList();
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }
}
