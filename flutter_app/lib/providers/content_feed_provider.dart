import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../core/network/api_exception.dart';
import '../core/network/dio_client.dart';
import '../data/models/category_model.dart';
import 'app_providers.dart';
import 'feed_provider.dart';

typedef ContentFilter = ({String? categoryId, String? kind, String? language, bool breaking, String sort});
const allContent = (categoryId: null, kind: null, language: null, breaking: false, sort: 'latest');

final categoriesProvider = FutureProvider<List<CategoryModel>>((ref) async {
  final res = await ref.watch(dioClientProvider).dio.get('/categories');
  return (DioClient.unwrap(res) as List).map((row) => CategoryModel.fromJson(row as Map<String, dynamic>)).toList();
});

final contentFeedProvider = NotifierProvider.autoDispose.family<ContentFeedController, FeedState, ContentFilter>(ContentFeedController.new);

class ContentFeedController extends Notifier<FeedState> {
  ContentFeedController(this.filter);
  final ContentFilter filter;
  int _generation = 0;
  @override
  FeedState build() {
    Future.microtask(load);
    return const FeedState();
  }
  Future<void> load() async {
    final generation = ++_generation;
    state = state.copyWith(isLoading: true);
    try {
      final result = await ref.read(articlesRepositoryProvider).feed(
        categoryId: filter.categoryId, kind: filter.kind, language: filter.language,
        breaking: filter.breaking, sort: filter.sort);
      if (!ref.mounted || generation != _generation) return;
      state = FeedState(items: result.items, isLoading: false, hasMore: result.hasMore);
    } on ApiException catch (error) {
      if (ref.mounted && generation == _generation) state = state.copyWith(isLoading: false, error: error.message);
    } catch (error) {
      if (ref.mounted && generation == _generation) state = state.copyWith(isLoading: false, error: error.toString());
    }
  }
  Future<void> loadMore() async {
    if (state.isLoading || state.isLoadingMore || !state.hasMore) return;
    final generation = _generation;
    state = state.copyWith(isLoadingMore: true);
    try {
      final result = await ref.read(articlesRepositoryProvider).feed(page: state.page + 1,
        categoryId: filter.categoryId, kind: filter.kind, language: filter.language,
        breaking: filter.breaking, sort: filter.sort);
      if (!ref.mounted || generation != _generation) return;
      final ids = state.items.map((a) => a.id).toSet();
      state = state.copyWith(items: [...state.items, ...result.items.where((a) => !ids.contains(a.id))],
        page: result.page, hasMore: result.hasMore, isLoadingMore: false);
    } on ApiException catch (error) {
      if (ref.mounted && generation == _generation) state = state.copyWith(isLoadingMore: false, error: error.message);
    } catch (error) {
      if (ref.mounted && generation == _generation) state = state.copyWith(isLoadingMore: false, error: error.toString());
    }
  }
}
