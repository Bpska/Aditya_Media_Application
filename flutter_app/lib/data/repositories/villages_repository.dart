import '../../core/network/dio_client.dart';
import '../models/paginated.dart';
import '../models/village_model.dart';

class VillagesRepository {
  VillagesRepository(this._client);
  final DioClient _client;

  Future<Paginated<VillageModel>> search({
    int page = 1,
    String? query,
    String? district,
    String? pin,
  }) async {
    try {
      final res = await _client.dio.get(
        '/villages',
        queryParameters: {
          'page': page,
          'limit': 20,
          if (query != null && query.isNotEmpty) 'search': query,
          if (district != null && district.isNotEmpty) 'district': district,
          if (pin != null && pin.isNotEmpty) 'pin': pin,
        },
      );
      final data = DioClient.unwrap(res) as Map<String, dynamic>;
      return Paginated.fromJson(data, VillageModel.fromJson);
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  Future<VillageModel> detail(String id) async {
    try {
      final res = await _client.dio.get('/villages/$id');
      return VillageModel.fromJson(
        DioClient.unwrap(res) as Map<String, dynamic>,
      );
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  /// Villages in the same district, used as a "neighbouring villages" suggestion row
  /// since the backend has no explicit adjacency relation yet.
  Future<List<VillageModel>> nearbyInDistrict(
    String district, {
    required String excludeId,
  }) async {
    try {
      final res = await _client.dio.get(
        '/villages',
        queryParameters: {'page': 1, 'limit': 10, 'district': district},
      );
      final data = DioClient.unwrap(res) as Map<String, dynamic>;
      final page = Paginated.fromJson(data, VillageModel.fromJson);
      return page.items.where((v) => v.id != excludeId).take(8).toList();
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  Future<void> submitCorrection({
    required String villageId,
    required String field,
    required String suggested,
    String? note,
  }) async {
    try {
      await _client.dio.post(
        '/villages/$villageId/corrections',
        data: {
          'field': field,
          'suggested': suggested,
          if (note != null && note.isNotEmpty) 'note': note,
        },
      );
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }
}
