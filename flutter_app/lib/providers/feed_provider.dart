import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/network/api_exception.dart';
import '../data/models/article_model.dart';
import 'app_providers.dart';

class FeedState {
  const FeedState({
    this.items = const [],
    this.isLoading = true,
    this.isLoadingMore = false,
    this.error,
    this.page = 1,
    this.hasMore = true,
  });

  final List<ArticleModel> items;
  final bool isLoading;
  final bool isLoadingMore;
  final String? error;
  final int page;
  final bool hasMore;

  FeedState copyWith({
    List<ArticleModel>? items,
    bool? isLoading,
    bool? isLoadingMore,
    String? error,
    int? page,
    bool? hasMore,
  }) => FeedState(
    items: items ?? this.items,
    isLoading: isLoading ?? this.isLoading,
    isLoadingMore: isLoadingMore ?? this.isLoadingMore,
    error: error,
    page: page ?? this.page,
    hasMore: hasMore ?? this.hasMore,
  );
}

final feedProvider = NotifierProvider<FeedController, FeedState>(
  FeedController.new,
);

class FeedController extends Notifier<FeedState> {
  @override
  FeedState build() {
    Future.microtask(load);
    return const FeedState();
  }

  Future<void> load() async {
    state = const FeedState(isLoading: true);
    try {
      final page = await ref.read(articlesRepositoryProvider).feed(page: 1);
      if (!ref.mounted) return;
      state = FeedState(
        items: page.items,
        isLoading: false,
        page: 1,
        hasMore: page.hasMore,
      );
    } on ApiException catch (e) {
      if (!ref.mounted) return;
      state = FeedState(isLoading: false, error: e.message, hasMore: false);
    } catch (e) {
      if (!ref.mounted) return;
      state = FeedState(isLoading: false, error: e.toString(), hasMore: false);
    }
  }

  Future<void> loadMore() async {
    if (state.isLoadingMore || !state.hasMore || state.isLoading) return;
    state = state.copyWith(isLoadingMore: true);
    try {
      final next = state.page + 1;
      final page = await ref.read(articlesRepositoryProvider).feed(page: next);
      if (!ref.mounted) return;
      state = state.copyWith(
        items: [...state.items, ...page.items],
        isLoadingMore: false,
        page: next,
        hasMore: page.hasMore,
      );
    } on ApiException catch (e) {
      if (!ref.mounted) return;
      state = state.copyWith(isLoadingMore: false, error: e.message);
    }
  }
}

/// Today's 12 rasi for the selected language.
final rasiTodayProvider = FutureProvider.autoDispose((ref) async {
  final lang = ref.watch(languageProvider);
  return ref.watch(astrologyRepositoryProvider).today(lang: lang);
});

/// Today's panchang (tithi/nakshatra/rahu-kaal/sunrise-sunset) mini-section.
final panchangTodayProvider = FutureProvider.autoDispose((ref) async {
  return ref.watch(astrologyRepositoryProvider).panchangToday();
});
