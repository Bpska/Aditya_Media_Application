import '../../core/network/dio_client.dart';
import '../models/article_model.dart';
import '../models/paginated.dart';

class ArticlesRepository {
  ArticlesRepository(this._client);
  final DioClient _client;

  Future<Paginated<ArticleModel>> feed({
    int page = 1,
    String? categoryId,
    String? kind,
    String? language,
    bool breaking = false,
    String sort = 'latest',
    String? search,
  }) async {
    try {
      final res = await _client.dio.get(
        '/articles',
        queryParameters: {
          'page': page,
          'limit': 20,
          'kind': ?kind,
          'language': ?language,
          if (breaking) 'breaking': true,
          'sort': sort,
          'categoryId': ?categoryId,
          if (search != null && search.isNotEmpty) 'search': search,
        },
      );
      final data = DioClient.unwrap(res) as Map<String, dynamic>;
      return Paginated.fromJson(data, ArticleModel.fromJson);
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }
}
