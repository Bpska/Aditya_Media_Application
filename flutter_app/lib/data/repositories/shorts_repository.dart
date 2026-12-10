import '../../core/network/dio_client.dart';
import '../models/paginated.dart';
import '../models/short_model.dart';

class ShortsRepository {
  ShortsRepository(this._client);
  final DioClient _client;

  Future<Paginated<ShortModel>> feed({int page = 1}) async {
    try {
      final res = await _client.dio.get(
        '/shorts/feed',
        queryParameters: {'page': page, 'limit': 10},
      );
      final data = DioClient.unwrap(res) as Map<String, dynamic>;
      return Paginated.fromJson(data, ShortModel.fromJson);
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  /// Returns the new liked state.
  Future<bool> toggleLike(String shortId) async {
    try {
      final res = await _client.dio.post('/shorts/$shortId/like');
      final data = DioClient.unwrap(res) as Map<String, dynamic>;
      return data['liked'] as bool? ?? false;
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  /// Returns the new following state.
  Future<bool> toggleFollow(String troupeId) async {
    try {
      final res = await _client.dio.post('/troupes/$troupeId/follow');
      final data = DioClient.unwrap(res) as Map<String, dynamic>;
      return data['following'] as bool? ?? false;
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  /// Total comment count for a short, fetched lazily (the feed endpoint omits it).
  Future<int> commentCount(String shortId) async {
    try {
      final res = await _client.dio.get(
        '/shorts/$shortId/comments',
        queryParameters: {'page': 1, 'limit': 1},
      );
      final data = DioClient.unwrap(res) as Map<String, dynamic>;
      return (data['total'] as int?) ?? 0;
    } catch (_) {
      return 0;
    }
  }
}
