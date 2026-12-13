import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:share_plus/share_plus.dart';

import '../../core/config/app_language.dart';
import '../../core/theme/app_colors.dart';
import '../../providers/app_providers.dart';
import '../../providers/auth_controller.dart';
import '../../providers/content_feed_provider.dart';
import '../../providers/shorts_provider.dart';
import '../../widgets/design_widgets.dart';

class MediaFeedScreen extends ConsumerStatefulWidget {
  const MediaFeedScreen({super.key});

  @override
  ConsumerState<MediaFeedScreen> createState() => _MediaFeedScreenState();
}

class _MediaFeedScreenState extends ConsumerState<MediaFeedScreen> {
  final int _filter = 0;
  final _scroll = ScrollController();
  final Set<String> _likedIds = {};
  final Set<String> _savedIds = {};
  final Set<String> _viewedIds = {};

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
      onResume: () {
        if (ModalRoute.isCurrentOf(context) == true) _refresh();
      },
    );
    Future.microtask(() {
      _loadBookmarks();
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

  Future<void> _loadBookmarks() async {
    if (ref.read(authControllerProvider).status != AuthStatus.authenticated) {
      return;
    }
    try {
      final res = await ref.read(dioClientProvider).dio.get('/users/me/bookmarks');
      final rows = (res.data?['data'] as List?) ?? const [];
      if (!mounted) return;
      setState(() {
        for (final row in rows) {
          final id = (row as Map<String, dynamic>)['articleId'] as String?;
          if (id != null) _savedIds.add(id);
        }
      });
    } catch (_) {}
  }

  @override
  void dispose() {
    _lifecycle.dispose();
    _scroll.dispose();
    super.dispose();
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

  Future<void> _toggleLike(String id, int type) async {
    if (ref.read(authControllerProvider).status != AuthStatus.authenticated) {
      context.push('/login');
      return;
    }
    final wasLiked = _likedIds.contains(id);
    setState(() {
      if (wasLiked) {
        _likedIds.remove(id);
      } else {
        _likedIds.add(id);
      }
    });
    try {
      if (type == 2) {
        await ref.read(shortsFeedProvider.notifier).toggleLike(id);
      } else {
        await ref.read(dioClientProvider).dio.post('/articles/$id/like');
      }
    } catch (_) {
      if (!mounted) return;
      setState(() {
        if (wasLiked) {
          _likedIds.add(id);
        } else {
          _likedIds.remove(id);
        }
      });
    }
  }

  Future<void> _toggleSave(String id, int type) async {
    if (ref.read(authControllerProvider).status != AuthStatus.authenticated) {
      context.push('/login');
      return;
    }
    final wasSaved = _savedIds.contains(id);
    setState(() {
      if (wasSaved) {
        _savedIds.remove(id);
      } else {
        _savedIds.add(id);
      }
    });
    if (type != 2) {
      try {
        final dio = ref.read(dioClientProvider).dio;
        if (wasSaved) {
          await dio.delete('/articles/$id/bookmark');
        } else {
          await dio.put('/articles/$id/bookmark');
        }
      } catch (_) {}
    }
  }

  @override
  Widget build(BuildContext context) {
    final articles = ref.watch(contentFeedProvider(_query));
    final videos = ref.watch(shortsFeedProvider);
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final outlineColor = isDark ? theme.dividerColor : AppColors.outline;
    final cardSurface = isDark
        ? theme.colorScheme.surfaceContainerHighest
        : AppColors.n50;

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
                  setState(() => _viewedIds.add(video.id));
                  ref.read(dioClientProvider).dio.post('/shorts/${video.id}/view').ignore();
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
        preferredSize: const Size.fromHeight(57),
        child: Material(
          color: theme.brightness == Brightness.dark
              ? AppColors.darkSkyNav
              : AppColors.lightSkyNav,
          child: SafeArea(
            bottom: false,
            child: Container(
              height: 56,
              padding: const EdgeInsets.symmetric(horizontal: 12),
              decoration: BoxDecoration(
                border: Border(bottom: BorderSide(color: outlineColor)),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const SizedBox(width: 48),
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: AppColors.brown,
                      border: Border.all(color: AppColors.amber, width: 2),
                    ),
                    child: const DesignImage('home_modern_bento', 0, radius: 99),
                  ),
                  IconButton(
                    tooltip: AppLanguage.text(context, 'Search'),
                    onPressed: () => context.push('/search'),
                    icon: const Icon(Icons.search_rounded, size: 22),
                  ),
                ],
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
          scrollCacheExtent: const ScrollCacheExtent.pixels(700),
          padding: const EdgeInsets.only(bottom: 112),
          itemCount: visible.length + 1,
          itemBuilder: (context, index) {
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
                        ref.read(contentFeedProvider(_query).notifier).loadMore(),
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
            final liked = _likedIds.contains(item.id);
            final saved = _savedIds.contains(item.id);
            final displayLikes = item.likes + (liked ? 1 : 0);

            return InkWell(
              key: ValueKey(item.id),
              onTap: item.open,
              child: Container(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 12),
                decoration: BoxDecoration(
                  color: isDark ? null : AppColors.card,
                  border: Border(bottom: BorderSide(color: outlineColor)),
                ),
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
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Flexible(
                                  child: Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Flexible(
                                        child: Text(
                                          item.author ?? 'adityamedia.official',
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: theme.textTheme.titleSmall?.copyWith(
                                            fontWeight: FontWeight.w600,
                                          ),
                                        ),
                                      ),
                                      const SizedBox(width: 4),
                                      const Icon(
                                        Icons.verified_rounded,
                                        size: 16,
                                        color: AppColors.success,
                                      ),
                                      const SizedBox(width: 6),
                                      Text(
                                        _relativeTime(item.date),
                                        style: theme.textTheme.bodySmall?.copyWith(
                                          color: theme.colorScheme.onSurfaceVariant,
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
                                    color: AppColors.amber.withValues(alpha: 0.14),
                                    borderRadius: BorderRadius.circular(99),
                                  ),
                                  child: Text(
                                    item.type == 2
                                        ? 'Video'
                                        : item.type == 3
                                        ? 'Story'
                                        : 'Admin',
                                    style: theme.textTheme.labelSmall?.copyWith(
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
                            if (item.audioUrl != null) ...[
                              const SizedBox(height: 10),
                              Container(
                                padding: const EdgeInsets.all(12),
                                decoration: BoxDecoration(
                                  color: cardSurface,
                                  borderRadius: BorderRadius.circular(18),
                                  border: Border.all(color: outlineColor),
                                ),
                                child: Row(
                                  children: [
                                    Container(
                                      width: 40,
                                      height: 40,
                                      decoration: const BoxDecoration(
                                        shape: BoxShape.circle,
                                        color: AppColors.amber,
                                      ),
                                      child: const Icon(
                                        Icons.play_arrow_rounded,
                                        color: AppColors.brownDeep,
                                        size: 22,
                                      ),
                                    ),
                                    const SizedBox(width: 12),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            'Audio Briefing',
                                            style: theme.textTheme.labelSmall?.copyWith(
                                              fontWeight: FontWeight.w600,
                                            ),
                                          ),
                                          const SizedBox(height: 6),
                                          ClipRRect(
                                            borderRadius: BorderRadius.circular(99),
                                            child: LinearProgressIndicator(
                                              value: 0.33,
                                              minHeight: 5,
                                              color: AppColors.amber,
                                              backgroundColor: outlineColor,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                            if (item.image != null || item.type == 2) ...[
                              const SizedBox(height: 10),
                              ClipRRect(
                                borderRadius: BorderRadius.circular(20),
                                child: Container(
                                  color: AppColors.brownDeep,
                                  child: Stack(
                                    alignment: Alignment.center,
                                    children: [
                                      if (item.image case final image?)
                                        AspectRatio(
                                          aspectRatio: 16 / 9,
                                          child: CachedNetworkImage(
                                            imageUrl: image,
                                            memCacheWidth: 960,
                                            fit: BoxFit.cover,
                                            errorWidget: (_, _, _) => ColoredBox(
                                              color: theme.colorScheme.surfaceContainerHighest,
                                            ),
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
                                        Container(
                                          width: 48,
                                          height: 48,
                                          decoration: const BoxDecoration(
                                            shape: BoxShape.circle,
                                            color: AppColors.amber,
                                          ),
                                          child: const Icon(
                                            Icons.play_arrow_rounded,
                                            color: AppColors.brownDeep,
                                            size: 28,
                                          ),
                                        ),
                                    ],
                                  ),
                                ),
                              ),
                            ],
                            const SizedBox(height: 10),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                InkWell(
                                  borderRadius: BorderRadius.circular(99),
                                  onTap: () => _toggleLike(item.id, item.type),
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
                                              : Icons.favorite_border_rounded,
                                          size: 20,
                                          color: liked
                                              ? AppColors.crimson
                                              : theme.colorScheme.onSurfaceVariant,
                                        ),
                                        const SizedBox(width: 4),
                                        Text(
                                          '$displayLikes',
                                          style: theme.textTheme.bodySmall?.copyWith(
                                            color: liked
                                                ? AppColors.crimson
                                                : theme.colorScheme.onSurfaceVariant,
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
                                      color: theme.colorScheme.onSurfaceVariant,
                                    ),
                                    const SizedBox(width: 4),
                                    Text(
                                      '${item.views + (_viewedIds.contains(item.id) ? 1 : 0)}',
                                      style: theme.textTheme.bodySmall?.copyWith(
                                        color: theme.colorScheme.onSurfaceVariant,
                                      ),
                                    ),
                                  ],
                                ),
                                InkWell(
                                  borderRadius: BorderRadius.circular(99),
                                  onTap: () async {
                                    ref
                                        .read(dioClientProvider)
                                        .dio
                                        .post(
                                          '/${item.type == 2 ? 'shorts' : 'articles'}/${item.id}/share',
                                        )
                                        .ignore();
                                    try {
                                      await SharePlus.instance.share(
                                        ShareParams(
                                          text:
                                              '${item.title}\n${item.text ?? ''}\nAditya Media',
                                        ),
                                      );
                                    } catch (e) {
                                      if (context.mounted) {
                                        ScaffoldMessenger.of(context)
                                            .showSnackBar(
                                          SnackBar(
                                            content: Text('Could not share: $e'),
                                          ),
                                        );
                                      }
                                    }
                                  },
                                  child: Padding(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 4,
                                      vertical: 4,
                                    ),
                                    child: Icon(
                                      Icons.send_rounded,
                                      size: 19,
                                      color: theme.colorScheme.onSurfaceVariant,
                                    ),
                                  ),
                                ),
                                InkWell(
                                  borderRadius: BorderRadius.circular(99),
                                  onTap: () => _toggleSave(item.id, item.type),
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
                                          : theme.colorScheme.onSurfaceVariant,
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
            );
          },
        ),
      ),
    );
  }
}
