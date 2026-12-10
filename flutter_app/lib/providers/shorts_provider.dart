import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/network/api_exception.dart';
import '../data/models/short_model.dart';
import 'app_providers.dart';

class ShortsState {
  const ShortsState({
    this.items = const [],
    this.isLoading = true,
    this.isLoadingMore = false,
    this.error,
    this.page = 1,
    this.hasMore = true,
  });

  final List<ShortModel> items;
  final bool isLoading;
  final bool isLoadingMore;
  final String? error;
  final int page;
  final bool hasMore;

  ShortsState copyWith({
    List<ShortModel>? items,
    bool? isLoading,
    bool? isLoadingMore,
    String? error,
    int? page,
    bool? hasMore,
  }) => ShortsState(
    items: items ?? this.items,
    isLoading: isLoading ?? this.isLoading,
    isLoadingMore: isLoadingMore ?? this.isLoadingMore,
    error: error,
    page: page ?? this.page,
    hasMore: hasMore ?? this.hasMore,
  );
}

/// Backs the Jatra Shorts vertical reel feed: pagination + optimistic
/// like/follow/comment-count updates shared across all reel items.
final shortsFeedProvider = NotifierProvider<ShortsFeedController, ShortsState>(
  ShortsFeedController.new,
);

class ShortsFeedController extends Notifier<ShortsState> {
  @override
  ShortsState build() {
    Future.microtask(load);
    return const ShortsState();
  }

  Future<void> load() async {
    state = const ShortsState(isLoading: true);
    try {
      final page = await ref.read(shortsRepositoryProvider).feed(page: 1);
      if (!ref.mounted) return;
      state = ShortsState(
        items: page.items,
        isLoading: false,
        page: 1,
        hasMore: page.hasMore,
      );
    } on ApiException catch (e) {
      if (!ref.mounted) return;
      state = ShortsState(isLoading: false, error: e.message, hasMore: false);
    } catch (e) {
      if (!ref.mounted) return;
      state = ShortsState(isLoading: false, error: e.toString(), hasMore: false);
    }
  }

  Future<void> loadMore() async {
    if (state.isLoadingMore || !state.hasMore || state.isLoading) return;
    state = state.copyWith(isLoadingMore: true);
    try {
      final next = state.page + 1;
      final page = await ref.read(shortsRepositoryProvider).feed(page: next);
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
    } catch (e) {
      if (!ref.mounted) return;
      state = state.copyWith(isLoadingMore: false, error: e.toString());
    }
  }

  void _replace(String id, ShortModel Function(ShortModel) update) {
    state = state.copyWith(
      items: [for (final s in state.items) s.id == id ? update(s) : s],
    );
  }

  /// Optimistic like toggle; reverts on failure.
  Future<void> toggleLike(String shortId) async {
    final current = state.items.firstWhere((s) => s.id == shortId);
    final optimistic = current.copyWith(
      isLiked: !current.isLiked,
      likeCount: current.likeCount + (current.isLiked ? -1 : 1),
    );
    _replace(shortId, (_) => optimistic);
    try {
      final liked = await ref
          .read(shortsRepositoryProvider)
          .toggleLike(shortId);
      if (!ref.mounted) return;
      _replace(shortId, (s) => s.copyWith(isLiked: liked));
    } on ApiException {
      if (!ref.mounted) return;
      _replace(shortId, (_) => current); // revert
    }
  }

  /// Local-only "save"/bookmark toggle for the reel icon rail (no dedicated
  /// short-bookmark endpoint exists yet on the backend).
  void toggleSaveLocal(String shortId) {
    _replace(shortId, (s) => s.copyWith(isSaved: !s.isSaved));
  }

  Future<void> toggleFollow(String shortId, String troupeId) async {
    final current = state.items.firstWhere((s) => s.id == shortId);
    final troupe = current.troupe;
    if (troupe == null) return;
    final optimisticTroupe = troupe.copyWith(isFollowing: !troupe.isFollowing);
    _replace(shortId, (s) => s.copyWith(troupe: optimisticTroupe));
    try {
      final following = await ref
          .read(shortsRepositoryProvider)
          .toggleFollow(troupeId);
      if (!ref.mounted) return;
      _replace(
        shortId,
        (s) => s.copyWith(troupe: troupe.copyWith(isFollowing: following)),
      );
    } on ApiException {
      if (!ref.mounted) return;
      _replace(shortId, (s) => s.copyWith(troupe: troupe)); // revert
    }
  }

  Future<void> fetchCommentCount(String shortId) async {
    final count = await ref
        .read(shortsRepositoryProvider)
        .commentCount(shortId);
    if (!ref.mounted) return;
    _replace(shortId, (s) => s.copyWith(commentCount: count));
  }
}
