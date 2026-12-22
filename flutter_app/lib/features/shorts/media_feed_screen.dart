import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:video_player/video_player.dart';

import '../../core/config/app_language.dart';
import '../../core/config/env.dart';
import '../../core/network/dio_client.dart';
import '../../providers/recent_activity_provider.dart';
import '../../core/theme/app_colors.dart';
import '../../providers/app_providers.dart';
import '../../providers/auth_controller.dart';
import '../../providers/content_feed_provider.dart';
import '../../providers/shorts_provider.dart';
import '../../widgets/design_widgets.dart';
import '../../widgets/liquid_glass.dart';
import '../../widgets/share_text.dart';

class MediaFeedScreen extends ConsumerStatefulWidget {
  const MediaFeedScreen({super.key});

  @override
  ConsumerState<MediaFeedScreen> createState() => _MediaFeedScreenState();
}

class _MediaFeedScreenState extends ConsumerState<MediaFeedScreen> {
  int _filter = 0;
  final _scroll = ScrollController();
  final _pending = <(String, bool)>{};
  final Set<String> _viewedIds = {};
  VideoPlayerController? _inlineController;
  String? _playingVideoId;
  bool _inlineMuted = false;
  bool _inlineLoading = false;

  static const ContentFilter _query = (
    categoryId: null,
    kind: null,
    language: null,
    breaking: false,
    sort: 'latest',
  );

  late final AppLifecycleListener _lifecycle;

  @override
  void initState() {
    super.initState();
    _lifecycle = AppLifecycleListener(
      onPause: _stopInlinePreview,
      onHide: _stopInlinePreview,
      onResume: () {
        if (ModalRoute.isCurrentOf(context) == true) _refresh();
      },
    );
    Future.microtask(() {
      if (!mounted) return;
      final articlesState = ref.read(contentFeedProvider(_query));
      final videosState = ref.read(shortsFeedProvider);
      if (articlesState.error != null ||
          videosState.error != null ||
          (articlesState.items.isEmpty && !articlesState.isLoading) ||
          (videosState.items.isEmpty && !videosState.isLoading)) {
        _refresh();
      }
    });
  }

  @override
  void dispose() {
    _stopInlinePreview(notify: false);
    _lifecycle.dispose();
    _scroll.dispose();
    super.dispose();
  }

  void _stopInlinePreview({bool notify = true}) {
    final old = _inlineController;
    _inlineController = null;
    _playingVideoId = null;
    _inlineLoading = false;
    old?.pause();
    old?.dispose();
    if (notify && mounted) setState(() {});
  }

  Future<void> _toggleInlinePreview(String videoId, String? url) async {
    if (url == null || url.isEmpty) {
      _stopInlinePreview();
      if (mounted) context.push('/shorts/video/$videoId');
      return;
    }
    if (_playingVideoId == videoId && _inlineController != null) {
      final c = _inlineController!;
      if (c.value.isInitialized) {
        c.value.isPlaying ? await c.pause() : await c.play();
        if (mounted) setState(() {});
      }
      return;
    }
    _stopInlinePreview(notify: false);
    final controller = VideoPlayerController.networkUrl(
      Uri.parse(url),
      videoPlayerOptions: VideoPlayerOptions(mixWithOthers: false),
    );
    setState(() {
      _playingVideoId = videoId;
      _inlineController = controller;
      _inlineLoading = true;
      _viewedIds.add(videoId);
    });
    ref.read(dioClientProvider).dio.post('/shorts/$videoId/view').ignore();
    try {
      await controller.initialize();
      if (!mounted || _inlineController != controller) {
        controller.dispose();
        return;
      }
      await controller.setVolume(_inlineMuted ? 0.0 : 1.0);
      await controller.setLooping(true);
      await controller.play();
      if (mounted) setState(() => _inlineLoading = false);
    } catch (_) {
      if (mounted && _inlineController == controller) {
        _stopInlinePreview();
      }
    }
  }

  Future<void> _refresh() async {
    await Future.wait([
      ref.read(contentFeedProvider(_query).notifier).load(),
      ref.read(shortsFeedProvider.notifier).load(),
    ]);
  }

  String _relativeTime(DateTime? date) {
    if (date == null) return 'now';
    final diff = DateTime.now().difference(date);
    if (diff.inMinutes < 60) return '${diff.inMinutes.clamp(1, 59)}m';
    if (diff.inHours < 24) return '${diff.inHours}h';
    return '${diff.inDays}d';
  }

  Future<void> _interact(
    String id,
    int type, {
    required bool save,
    bool saved = false,
  }) async {
    if (ref.read(authControllerProvider).user == null) {
      context.push('/login');
      return;
    }
    final key = (id, save);
    if (!_pending.add(key)) return;
    try {
      if (type == 2) {
        final feed = ref.read(shortsFeedProvider.notifier);
        await (save ? feed.toggleSave(id) : feed.toggleLike(id));
      } else {
        final dio = ref.read(dioClientProvider).dio;
        if (!save) {
          await dio.post('/articles/$id/like');
        } else if (saved) {
          await dio.delete('/articles/$id/bookmark');
        } else {
          await dio.put('/articles/$id/bookmark');
        }
        if (!mounted) return;
        ref.invalidate(articleInteractionsProvider);
        ref.invalidate(recentActivityProvider);
      }
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(DioClient.toApiException(error).message)),
        );
      }
    } finally {
      _pending.remove(key);
    }
  }

  @override
  Widget build(BuildContext context) {
    final articles = ref.watch(contentFeedProvider(_query));
    final videos = ref.watch(shortsFeedProvider);
    final shortById = {for (final short in videos.items) short.id: short};
    final ids = articles.items.map((article) => article.id).toList();
    final likedArticles = <String>{};
    final savedArticles = <String>{};
    final likeCounts = <String, int>{};
    for (var start = 0; start < ids.length; start += 100) {
      final end = (start + 100).clamp(0, ids.length);
      final state = ref.watch(
        articleInteractionsProvider(ids.sublist(start, end).join(',')),
      );
      final data = state.value;
      if (data == null) continue;
      likedArticles.addAll((data['liked'] as List? ?? const []).cast<String>());
      savedArticles.addAll((data['saved'] as List? ?? const []).cast<String>());
      likeCounts.addAll(
        (data['counts'] as Map? ?? const {}).cast<String, int>(),
      );
    }
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final outlineColor = isDark ? theme.dividerColor : AppColors.outline;

    final entries =
        <
            ({
              String id,
              int type,
              DateTime? date,
              String title,
              String? author,
              String? image,
              String? audioUrl,
              String? text,
              int likes,
              int views,
              VoidCallback open,
            })
          >[
            for (final article in articles.items)
              (
                id: article.id,
                type: article.kind == 'post' ? 1 : 3,
                date: article.publishedAt,
                title: article.title,
                author: article.authorName,
                image: article.coverUrl,
                audioUrl: article.audioUrl,
                text:
                    article.summary ??
                    (article.kind == 'post' ? article.body : null),
                likes: article.likeCount,
                views: article.viewCount,
                open: () {
                  setState(() => _viewedIds.add(article.id));
                  context.push('/article/${article.slug}', extra: article);
                },
              ),
            for (final video in videos.items)
              (
                id: video.id,
                type: 2,
                date: video.publishedAt,
                title: video.caption ?? 'Stage highlight',
                author: video.troupe?.name,
                image: video.posterUrl,
                audioUrl: null,
                text: null,
                likes: video.likeCount,
                views: video.viewCount,
                open: () {
                  _stopInlinePreview();
                  setState(() => _viewedIds.add(video.id));
                  ref
                      .read(dioClientProvider)
                      .dio
                      .post('/shorts/${video.id}/view')
                      .ignore();
                  context.push('/shorts/video/${video.id}');
                },
              ),
          ]
          ..sort((a, b) {
            final time = (b.date?.millisecondsSinceEpoch ?? 0).compareTo(
              a.date?.millisecondsSinceEpoch ?? 0,
            );
            return time == 0 ? a.id.compareTo(b.id) : time;
          });

    final visible = entries
        .where((item) => _filter == 0 || item.type == _filter)
        .toList();
    final loading = (articles.isLoading || videos.isLoading) && visible.isEmpty;
    final loadingMore = articles.isLoadingMore || videos.isLoadingMore;
    final hasMore = articles.hasMore || videos.hasMore;
    final bothFailed = articles.error != null && videos.error != null;
    final errorDetail = articles.error ?? videos.error;

    return Scaffold(
      appBar: PreferredSize(
        preferredSize: const Size.fromHeight(68),
        child: Material(
          color: isDark ? AppColors.darkSkyNav : AppColors.lightSkyNav,
          child: SafeArea(
            bottom: false,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(14, 8, 14, 6),
              child: LiquidGlass(
                dark: isDark,
                blur: false,
                borderRadius: BorderRadius.circular(999),
                padding: const EdgeInsets.fromLTRB(8, 5, 8, 5),
                child: Row(
                  children: [
                    Container(
                      width: 40,
                      height: 40,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: Colors.white,
                        border: Border.all(
                          color: AppColors.amber.withValues(alpha: 0.45),
                          width: 1.5,
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: AppColors.brown.withValues(alpha: 0.14),
                            blurRadius: 8,
                            offset: const Offset(0, 2),
                          ),
                        ],
                      ),
                      child: ClipOval(
                        child: Image.asset(
                          'assets/design/brand_logo.jpeg',
                          width: 40,
                          height: 40,
                          fit: BoxFit.cover,
                          cacheWidth: 120,
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        AppLanguage.text(context, 'Community'),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: theme.textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w800,
                          color: isDark ? Colors.white : AppColors.brown,
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    DecoratedBox(
                      decoration: designHeaderPill(context),
                      child: IconButton(
                        constraints: const BoxConstraints.tightFor(
                          width: 40,
                          height: 40,
                        ),
                        padding: EdgeInsets.zero,
                        tooltip: AppLanguage.text(context, 'Search'),
                        onPressed: () => context.push('/search'),
                        icon: const Icon(Icons.search_rounded, size: 21),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
      body: RefreshIndicator(
        onRefresh: _refresh,
        child: ListView.builder(
          controller: _scroll,
          physics: const AlwaysScrollableScrollPhysics(
            parent: BouncingScrollPhysics(),
          ),
          scrollCacheExtent: const ScrollCacheExtent.pixels(360),
          padding: const EdgeInsets.only(bottom: 112),
          itemCount: visible.length + 2,
          itemBuilder: (context, position) {
            if (position == 0) {
              return Padding(
                padding: const EdgeInsets.fromLTRB(12, 10, 12, 6),
                child: Column(
                  children: [
                    DesignTabs(
                      labels: [
                        for (final label in ['All', 'Posts', 'Videos', 'Blogs'])
                          AppLanguage.text(context, label),
                      ],
                      selected: _filter,
                      onSelected: (filter) => setState(() => _filter = filter),
                    ),
                    const SizedBox(height: 10),
                    DesignCard(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 12,
                      ),
                      onTap: () => context.push('/medical-consultancy'),
                      child: Row(
                        children: [
                          Container(
                            width: 40,
                            height: 40,
                            decoration: BoxDecoration(
                              color: AppColors.success.withValues(alpha: 0.14),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: const Icon(
                              Icons.medical_services_outlined,
                              color: AppColors.success,
                              size: 22,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  ref.watch(languageProvider) == 'od'
                                      ? 'ଆମ ଶରୀର'
                                      : 'Our Health',
                                  style: theme.textTheme.titleSmall?.copyWith(
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  ref.watch(languageProvider) == 'od'
                                      ? 'ଡାକ୍ତରୀ ପରାମର୍ଶ, ଶରୀର ଅଙ୍ଗ, ସ୍ୱାସ୍ଥ୍ୟ ନିୟମ ଓ ରୋଗ'
                                      : 'Doctor consultation, body parts, health tips & diseases',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: theme.textTheme.bodySmall?.copyWith(
                                    color: AppColors.muted,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const Icon(
                            Icons.chevron_right_rounded,
                            color: AppColors.muted,
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              );
            }
            final index = position - 1;
            if (index >= visible.length) {
              if (loading || loadingMore) {
                return const Center(
                  child: Padding(
                    padding: EdgeInsets.all(24),
                    child: CircularProgressIndicator(),
                  ),
                );
              }
              if (bothFailed && visible.isEmpty) {
                return Padding(
                  padding: const EdgeInsets.all(16),
                  child: DesignEmpty(
                    'Could not load community feed',
                    errorDetail ?? 'Check your connection and try again.',
                    action: DesignButton('Retry', onPressed: _refresh),
                  ),
                );
              }
              if (hasMore) {
                return Center(
                  child: TextButton(
                    onPressed: () async {
                      await Future.wait([
                        ref
                            .read(contentFeedProvider(_query).notifier)
                            .loadMore(),
                        ref.read(shortsFeedProvider.notifier).loadMore(),
                      ]);
                    },
                    child: const Text('Load more'),
                  ),
                );
              }
              return visible.isEmpty
                  ? const Padding(
                      padding: EdgeInsets.all(24),
                      child: DesignEmpty(
                        'No community posts yet',
                        'Admin updates, stories, and stage highlights will appear here.',
                      ),
                    )
                  : const SizedBox.shrink();
            }

            final item = visible[index];
            final short = shortById[item.id];
            final liked = short?.isLiked ?? likedArticles.contains(item.id);
            final saved = short?.isSaved ?? savedArticles.contains(item.id);
            final displayLikes = likeCounts[item.id] ?? item.likes;

            return Padding(
              key: ValueKey(item.id),
              padding: const EdgeInsets.fromLTRB(12, 8, 12, 2),
              child: Material(
                color: isDark ? AppColors.darkSurface : Colors.white,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(18),
                  side: BorderSide(color: outlineColor.withValues(alpha: 0.7)),
                ),
                elevation: isDark ? 0 : 1,
                shadowColor: AppColors.brown.withValues(alpha: 0.08),
                clipBehavior: Clip.antiAlias,
                child: InkWell(
                  onTap: item.open,
                  child: Container(
                    padding: const EdgeInsets.fromLTRB(14, 14, 14, 12),
                    child: IntrinsicHeight(
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Column(
                            children: [
                              Container(
                                width: 40,
                                height: 40,
                                decoration: BoxDecoration(
                                  shape: BoxShape.circle,
                                  color: AppColors.brown,
                                  border: Border.all(
                                    color: AppColors.amber,
                                    width: 1,
                                  ),
                                ),
                                child: const DesignImage(
                                  'home_modern_bento',
                                  0,
                                  radius: 99,
                                ),
                              ),
                              const SizedBox(height: 6),
                              Expanded(
                                child: Container(
                                  width: 2,
                                  decoration: BoxDecoration(
                                    color: outlineColor,
                                    borderRadius: BorderRadius.circular(99),
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    Flexible(
                                      child: Row(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          Flexible(
                                            child: Text(
                                              item.author ??
                                                  'adityamedia.official',
                                              maxLines: 1,
                                              overflow: TextOverflow.ellipsis,
                                              style: theme.textTheme.titleSmall
                                                  ?.copyWith(
                                                    fontWeight: FontWeight.w600,
                                                  ),
                                            ),
                                          ),
                                          const SizedBox(width: 4),
                                          const Icon(
                                            Icons.verified_rounded,
                                            size: 16,
                                            color: Color(0xFF1D9BF0),
                                          ),
                                          const SizedBox(width: 6),
                                          Text(
                                            _relativeTime(item.date),
                                            style: theme.textTheme.bodySmall
                                                ?.copyWith(
                                                  color: theme
                                                      .colorScheme
                                                      .onSurfaceVariant,
                                                ),
                                          ),
                                        ],
                                      ),
                                    ),
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 8,
                                        vertical: 2,
                                      ),
                                      decoration: BoxDecoration(
                                        color: AppColors.amber.withValues(
                                          alpha: 0.14,
                                        ),
                                        borderRadius: BorderRadius.circular(99),
                                      ),
                                      child: Text(
                                        item.type == 2
                                            ? 'Video'
                                            : item.type == 3
                                            ? 'Story'
                                            : 'Admin',
                                        style: theme.textTheme.labelSmall
                                            ?.copyWith(
                                              color: AppColors.crimson,
                                              fontWeight: FontWeight.w600,
                                            ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 8),
                                Text(
                                  item.title,
                                  style: theme.textTheme.titleMedium?.copyWith(
                                    fontWeight: FontWeight.w700,
                                    height: 1.25,
                                  ),
                                ),
                                if (item.text case final body?) ...[
                                  const SizedBox(height: 4),
                                  Text(
                                    body.replaceAll(RegExp(r'<[^>]+>'), ''),
                                    style: theme.textTheme.bodyMedium,
                                    maxLines: 5,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ],
                                if (item.image != null || item.type == 2) ...[
                                  const SizedBox(height: 10),
                                  ClipRRect(
                                    borderRadius: BorderRadius.circular(20),
                                    child: GestureDetector(
                                      onTap: item.type == 2
                                          ? () => _toggleInlinePreview(
                                              item.id,
                                              short?.hlsUrl,
                                            )
                                          : item.open,
                                      child: Container(
                                        color: Colors.black,
                                        child: AspectRatio(
                                          aspectRatio: 16 / 9,
                                          child:
                                              item.type == 2 &&
                                                  _playingVideoId == item.id &&
                                                  _inlineController != null
                                              ? ValueListenableBuilder<
                                                  VideoPlayerValue
                                                >(
                                                  valueListenable:
                                                      _inlineController!,
                                                  builder: (context, value, _) {
                                                    if (!value.isInitialized ||
                                                        _inlineLoading) {
                                                      return Stack(
                                                        fit: StackFit.expand,
                                                        children: [
                                                          if (item.image
                                                              case final img?)
                                                            CachedNetworkImage(
                                                              imageUrl: img,
                                                              fit: BoxFit.cover,
                                                            ),
                                                          const Center(
                                                            child:
                                                                CircularProgressIndicator(
                                                                  color: Colors
                                                                      .white,
                                                                ),
                                                          ),
                                                        ],
                                                      );
                                                    }
                                                    final ratio =
                                                        value.aspectRatio > 0
                                                        ? value.aspectRatio
                                                        : (16 / 9);
                                                    return Stack(
                                                      fit: StackFit.expand,
                                                      children: [
                                                        Center(
                                                          child: AspectRatio(
                                                            aspectRatio: ratio,
                                                            child: VideoPlayer(
                                                              _inlineController!,
                                                            ),
                                                          ),
                                                        ),
                                                        if (!value.isPlaying)
                                                          Center(
                                                            child: Container(
                                                              width: 52,
                                                              height: 52,
                                                              decoration:
                                                                  const BoxDecoration(
                                                                    shape: BoxShape
                                                                        .circle,
                                                                    color: Colors
                                                                        .black54,
                                                                  ),
                                                              child: const Icon(
                                                                Icons
                                                                    .play_arrow_rounded,
                                                                color: Colors
                                                                    .white,
                                                                size: 32,
                                                              ),
                                                            ),
                                                          ),
                                                        Positioned(
                                                          right: 8,
                                                          bottom: 10,
                                                          child: Row(
                                                            mainAxisSize:
                                                                MainAxisSize
                                                                    .min,
                                                            children: [
                                                              GestureDetector(
                                                                onTap: () async {
                                                                  final next =
                                                                      !_inlineMuted;
                                                                  setState(
                                                                    () =>
                                                                        _inlineMuted =
                                                                            next,
                                                                  );
                                                                  await _inlineController
                                                                      ?.setVolume(
                                                                        next
                                                                            ? 0.0
                                                                            : 1.0,
                                                                      );
                                                                },
                                                                child: Container(
                                                                  padding:
                                                                      const EdgeInsets.all(
                                                                        6,
                                                                      ),
                                                                  decoration: const BoxDecoration(
                                                                    shape: BoxShape
                                                                        .circle,
                                                                    color: Colors
                                                                        .black54,
                                                                  ),
                                                                  child: Icon(
                                                                    _inlineMuted
                                                                        ? Icons
                                                                              .volume_off_rounded
                                                                        : Icons
                                                                              .volume_up_rounded,
                                                                    color: Colors
                                                                        .white,
                                                                    size: 18,
                                                                  ),
                                                                ),
                                                              ),
                                                              const SizedBox(
                                                                width: 6,
                                                              ),
                                                              GestureDetector(
                                                                onTap:
                                                                    item.open,
                                                                child: Container(
                                                                  padding:
                                                                      const EdgeInsets.all(
                                                                        6,
                                                                      ),
                                                                  decoration: const BoxDecoration(
                                                                    shape: BoxShape
                                                                        .circle,
                                                                    color: Colors
                                                                        .black54,
                                                                  ),
                                                                  child: const Icon(
                                                                    Icons
                                                                        .open_in_full_rounded,
                                                                    color: Colors
                                                                        .white,
                                                                    size: 18,
                                                                  ),
                                                                ),
                                                              ),
                                                            ],
                                                          ),
                                                        ),
                                                        Positioned(
                                                          left: 0,
                                                          right: 0,
                                                          bottom: 0,
                                                          child: VideoProgressIndicator(
                                                            _inlineController!,
                                                            allowScrubbing:
                                                                true,
                                                            padding:
                                                                EdgeInsets.zero,
                                                            colors: const VideoProgressColors(
                                                              playedColor:
                                                                  Color(
                                                                    0xFFFF0033,
                                                                  ),
                                                              bufferedColor:
                                                                  Colors
                                                                      .white38,
                                                              backgroundColor:
                                                                  Colors
                                                                      .white12,
                                                            ),
                                                          ),
                                                        ),
                                                      ],
                                                    );
                                                  },
                                                )
                                              : Stack(
                                                  fit: StackFit.expand,
                                                  alignment: Alignment.center,
                                                  children: [
                                                    if (item.image
                                                        case final image?)
                                                      CachedNetworkImage(
                                                        imageUrl: image,
                                                        memCacheWidth: 960,
                                                        fit: BoxFit.cover,
                                                        errorWidget:
                                                            (
                                                              _,
                                                              _,
                                                              _,
                                                            ) => ColoredBox(
                                                              color: theme
                                                                  .colorScheme
                                                                  .surfaceContainerHighest,
                                                            ),
                                                      )
                                                    else
                                                      const DesignImage(
                                                        'shorts_blogs',
                                                        0,
                                                        height: 170,
                                                        width: double.infinity,
                                                      ),
                                                    if (item.type == 2)
                                                      Center(
                                                        child: Container(
                                                          width: 52,
                                                          height: 52,
                                                          decoration:
                                                              const BoxDecoration(
                                                                shape: BoxShape
                                                                    .circle,
                                                                color: AppColors
                                                                    .amber,
                                                              ),
                                                          child: const Icon(
                                                            Icons
                                                                .play_arrow_rounded,
                                                            color: AppColors
                                                                .brownDeep,
                                                            size: 30,
                                                          ),
                                                        ),
                                                      ),
                                                  ],
                                                ),
                                        ),
                                      ),
                                    ),
                                  ),
                                ],
                                const SizedBox(height: 10),
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    InkWell(
                                      borderRadius: BorderRadius.circular(99),
                                      onTap: () => _interact(
                                        item.id,
                                        item.type,
                                        save: false,
                                      ),
                                      child: Padding(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 4,
                                          vertical: 4,
                                        ),
                                        child: Row(
                                          children: [
                                            Icon(
                                              liked
                                                  ? Icons.favorite_rounded
                                                  : Icons
                                                        .favorite_border_rounded,
                                              size: 20,
                                              color: liked
                                                  ? const Color(0xFFE53935)
                                                  : theme
                                                        .colorScheme
                                                        .onSurfaceVariant,
                                            ),
                                            const SizedBox(width: 4),
                                            Text(
                                              '$displayLikes',
                                              style: theme.textTheme.bodySmall
                                                  ?.copyWith(
                                                    color: liked
                                                        ? const Color(
                                                            0xFFE53935,
                                                          )
                                                        : theme
                                                              .colorScheme
                                                              .onSurfaceVariant,
                                                  ),
                                            ),
                                          ],
                                        ),
                                      ),
                                    ),
                                    Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Icon(
                                          Icons.visibility_outlined,
                                          size: 18,
                                          color: theme
                                              .colorScheme
                                              .onSurfaceVariant,
                                        ),
                                        const SizedBox(width: 4),
                                        Text(
                                          '${item.views + (_viewedIds.contains(item.id) ? 1 : 0)}',
                                          style: theme.textTheme.bodySmall
                                              ?.copyWith(
                                                color: theme
                                                    .colorScheme
                                                    .onSurfaceVariant,
                                              ),
                                        ),
                                      ],
                                    ),
                                    Builder(
                                      builder: (btnCtx) => InkWell(
                                        borderRadius: BorderRadius.circular(99),
                                        onTap: () {
                                          ref
                                              .read(dioClientProvider)
                                              .dio
                                              .post(
                                                '/${item.type == 2 ? 'shorts' : 'articles'}/${item.id}/share',
                                              )
                                              .ignore();
                                          final videoLink =
                                              '${Env.websiteBaseUrl}/videos?v=${item.id}';
                                          final text = item.type == 2
                                              ? '${item.title}\n\nWatch Video: $videoLink${short?.hlsUrl != null ? '\nDirect Link: ${short!.hlsUrl}' : ''}\nDownload Aditya Media App: ${Env.appDownloadUrl}'
                                              : '${item.title}\n${item.text ?? ''}\nRead more on Aditya Media: ${Env.websiteBaseUrl}\nDownload App: ${Env.appDownloadUrl}';
                                          shareText(
                                            btnCtx,
                                            text.trim(),
                                            title: item.title,
                                          );
                                        },
                                        child: Padding(
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 4,
                                            vertical: 4,
                                          ),
                                          child: Icon(
                                            Icons.send_rounded,
                                            size: 19,
                                            color: theme
                                                .colorScheme
                                                .onSurfaceVariant,
                                          ),
                                        ),
                                      ),
                                    ),
                                    InkWell(
                                      borderRadius: BorderRadius.circular(99),
                                      onTap: () => _interact(
                                        item.id,
                                        item.type,
                                        save: true,
                                        saved: saved,
                                      ),
                                      child: Padding(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 4,
                                          vertical: 4,
                                        ),
                                        child: Icon(
                                          saved
                                              ? Icons.bookmark_rounded
                                              : Icons.bookmark_border_rounded,
                                          size: 20,
                                          color: saved
                                              ? AppColors.amber
                                              : theme
                                                    .colorScheme
                                                    .onSurfaceVariant,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}
