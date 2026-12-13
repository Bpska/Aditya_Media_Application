import '../../core/network/dio_client.dart';
import '../models/paginated.dart';
import '../models/short_model.dart';

class ShortsRepository {
  ShortsRepository(this._client);
  final DioClient _client;

  Future<Paginated<ShortModel>> feed({
    int page = 1,
    bool personalized = false,
  }) async {
    try {
      final res = await _client.dio.get(
        personalized ? '/shorts/my-feed' : '/shorts/feed',
        queryParameters: {'page': page, 'limit': 10},
      );
      final data = DioClient.unwrap(res) as Map<String, dynamic>;
      return Paginated.fromJson(data, ShortModel.fromJson);
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  Future<ShortModel> item(String id, {required bool personalized}) async {
    try {
      final response = await _client.dio.get(
        personalized ? '/shorts/my-item/$id' : '/shorts/item/$id',
      );
      return ShortModel.fromJson(
        DioClient.unwrap(response) as Map<String, dynamic>,
      );
    } catch (error) {
      throw DioClient.toApiException(error);
    }
  }

  Future<void> setSaved(String id, bool saved) async {
    try {
      if (saved) {
        await _client.dio.put('/shorts/$id/bookmark');
      } else {
        await _client.dio.delete('/shorts/$id/bookmark');
      }
    } catch (error) {
      throw DioClient.toApiException(error);
    }
  }

  Future<({bool liked, int likeCount})> toggleLike(String shortId) async {
    try {
      final res = await _client.dio.post('/shorts/$shortId/like');
      final data = DioClient.unwrap(res) as Map<String, dynamic>;
      return (
        liked: data['liked'] == true,
        likeCount: data['likeCount'] as int? ?? 0,
      );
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
