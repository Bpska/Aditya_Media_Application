import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/network/api_exception.dart';
import '../data/models/short_model.dart';
import 'app_providers.dart';
import 'auth_controller.dart';
import 'recent_activity_provider.dart';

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
  Future<void>? _loading;
  String? _loadingUser;

  bool _isForUser(String? userId) =>
      ref.mounted && ref.read(authControllerProvider).user?.id == userId;

  @override
  ShortsState build() {
    ref.watch(authControllerProvider.select((s) => s.user?.id));
    Future.microtask(load);
    return const ShortsState();
  }

  Future<void> load() {
    final userId = ref.read(authControllerProvider).user?.id;
    final pending = _loading;
    if (pending != null && _loadingUser == userId) return pending;
    _loadingUser = userId;
    final request = _loadFor(userId);
    _loading = request;
    return request.whenComplete(() {
      if (identical(_loading, request)) _loading = null;
    });
  }

  Future<void> _loadFor(String? userId) async {
    state = const ShortsState(isLoading: true);
    try {
      final page = await ref
          .read(shortsRepositoryProvider)
          .feed(page: 1, personalized: userId != null);
      if (!_isForUser(userId)) return;
      state = ShortsState(
        items: page.items,
        isLoading: false,
        page: 1,
        hasMore: page.hasMore,
      );
    } on ApiException catch (e) {
      if (!_isForUser(userId)) return;
      state = ShortsState(isLoading: false, error: e.message, hasMore: false);
    } catch (e) {
      if (!_isForUser(userId)) return;
      state = ShortsState(
        isLoading: false,
        error: e.toString(),
        hasMore: false,
      );
    }
  }

  Future<void> loadMore() async {
    if (state.isLoadingMore || !state.hasMore || state.isLoading) return;
    final userId = ref.read(authControllerProvider).user?.id;
    state = state.copyWith(isLoadingMore: true);
    try {
      final next = state.page + 1;
      final page = await ref
          .read(shortsRepositoryProvider)
          .feed(page: next, personalized: userId != null);
      if (!_isForUser(userId)) return;
      state = state.copyWith(
        items: [
          ...state.items,
          ...page.items.where(
            (item) => !state.items.any((existing) => existing.id == item.id),
          ),
        ],
        isLoadingMore: false,
        page: next,
        hasMore: page.hasMore,
      );
    } on ApiException catch (e) {
      if (!_isForUser(userId)) return;
      state = state.copyWith(isLoadingMore: false, error: e.message);
    } catch (e) {
      if (!_isForUser(userId)) return;
      state = state.copyWith(isLoadingMore: false, error: e.toString());
    }
  }

  void _replace(String id, ShortModel Function(ShortModel) update) {
    state = state.copyWith(
      items: [for (final s in state.items) s.id == id ? update(s) : s],
    );
  }

  final _liking = <String>{};
  final _saving = <String>{};

  Future<void> toggleLike(String shortId) async {
    if (!_liking.add(shortId)) return;
    final userId = ref.read(authControllerProvider).user?.id;
    try {
      final result = await ref
          .read(shortsRepositoryProvider)
          .toggleLike(shortId);
      if (!_isForUser(userId)) return;
      _replace(
        shortId,
        (short) =>
            short.copyWith(isLiked: result.liked, likeCount: result.likeCount),
      );
      ref.invalidate(recentActivityProvider);
    } finally {
      _liking.remove(shortId);
    }
  }

  Future<void> toggleSave(String shortId) async {
    final current = state.items
        .where((short) => short.id == shortId)
        .firstOrNull;
    if (current == null || !_saving.add(shortId)) return;
    final userId = ref.read(authControllerProvider).user?.id;
    try {
      await ref
          .read(shortsRepositoryProvider)
          .setSaved(shortId, !current.isSaved);
      if (!_isForUser(userId)) return;
      _replace(shortId, (short) => short.copyWith(isSaved: !current.isSaved));
      ref.invalidate(recentActivityProvider);
    } finally {
      _saving.remove(shortId);
    }
  }

  Future<void> ensureItem(String id) async {
    final userId = ref.read(authControllerProvider).user?.id;
    if (state.items.any((item) => item.id == id)) return;
    if (_loading case final loading?) await loading;
    if (!_isForUser(userId) || state.items.any((item) => item.id == id)) {
      return;
    }
    final item = await ref
        .read(shortsRepositoryProvider)
        .item(id, personalized: userId != null);
    if (!_isForUser(userId)) return;
    state = state.copyWith(
      items: [item, ...state.items.where((item) => item.id != id)],
    );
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
