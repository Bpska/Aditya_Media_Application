import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:share_plus/share_plus.dart';
import 'package:media_kit_video/media_kit_video.dart';

import '../../core/theme/app_colors.dart';
import '../../widgets/liquid_glass.dart';
import '../../core/theme/stitch_icons.dart';
import '../../data/models/short_model.dart';
import '../../providers/shorts_provider.dart';
import '../../providers/auth_controller.dart';
import '../../widgets/async_views.dart';
import '../../widgets/comments_section.dart';
import '../../widgets/design_widgets.dart';
import 'reel_controller_pool.dart';

class ShortsScreen extends ConsumerStatefulWidget {
  const ShortsScreen({super.key, this.initialId});
  final String? initialId;
  @override
  ConsumerState<ShortsScreen> createState() => _ShortsScreenState();
}

class _ShortsScreenState extends ConsumerState<ShortsScreen> {
  late final PageController _pages;
  final _pool = ReelControllerPool(preloadWindow: 3);
  bool _muted = false, _paused = true;
  int _index = 0;
  bool _opening = false;
  String? _openError;

  @override
  void initState() {
    super.initState();
    final items = ref.read(shortsFeedProvider).items;
    final index = items.indexWhere((item) => item.id == widget.initialId);
    _index = index < 0 ? 0 : index;
    _paused = widget.initialId == null;
    _pages = PageController(initialPage: _index);
    if (index < 0 && widget.initialId != null) {
      _opening = true;
      Future.microtask(_openInitial);
    }
  }

  Future<void> _openInitial() async {
    if (!mounted) return;
    setState(() {
      _opening = true;
      _openError = null;
    });
    try {
      await ref.read(shortsFeedProvider.notifier).ensureItem(widget.initialId!);
      if (!mounted) return;
      final items = ref.read(shortsFeedProvider).items;
      _index = items.indexWhere((item) => item.id == widget.initialId);
      if (_index < 0) throw StateError('Video could not be opened.');
      if (_index > 0) {
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (mounted && _pages.hasClients) _pages.jumpToPage(_index);
        });
      }
    } catch (error) {
      if (mounted) _openError = '$error';
    } finally {
      if (mounted) setState(() => _opening = false);
    }
  }

  Future<void> _interact(
    Future<void> Function(ShortsFeedController) action,
  ) async {
    if (ref.read(authControllerProvider).user == null) {
      context.push('/login');
      return;
    }
    try {
      await action(ref.read(shortsFeedProvider.notifier));
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text('$error')));
      }
    }
  }

  @override
  void dispose() {
    _pages.dispose();
    _pool.disposeAll();
    super.dispose();
  }

  void _onPageChanged(List<ShortModel> items, int i) {
    setState(() {
      _index = i;
      _paused = false;
    });
    _pool.reconcile([for (final s in items) s.id], i);
    final current = items[i];
    if (current.hlsUrl != null) {
      _pool.play(current.id);
      _pool.setMuted(current.id, _muted);
    }
    for (int k = 0; k < items.length; k++) {
      if (k != i) _pool.pause(items[k].id);
    }
    for (int k = i + 1; k <= i + 3 && k < items.length; k++) {
      if (items[k].hlsUrl != null) {
        _pool.controllerFor(items[k].id, items[k].hlsUrl!);
      }
    }
    ref.read(shortsFeedProvider.notifier).fetchCommentCount(current.id);
    if (i >= items.length - 3) ref.read(shortsFeedProvider.notifier).loadMore();
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(shortsFeedProvider);
    return Scaffold(
      backgroundColor: AppColors.brownDeep,
      body: _opening || state.isLoading
          ? const LoadingView()
          : _openError != null
          ? ErrorView(message: _openError!, onRetry: _openInitial)
          : state.error != null && state.items.isEmpty
          ? ErrorView(
              message: state.error!,
              onRetry: () => ref.read(shortsFeedProvider.notifier).load(),
            )
          : state.items.isEmpty
          ? const DesignEmpty(
              'No shorts available',
              'New stage performances will appear here.',
              icon: StitchIcons.smart_display,
            )
          : PageView.builder(
              controller: _pages,
              scrollDirection: Axis.vertical,
              itemCount: state.items.length,
              onPageChanged: (i) => _onPageChanged(state.items, i),
              itemBuilder: (c, i) {
                final short = state.items[i];
                final controller = short.hlsUrl == null
                    ? null
                    : _pool.controllerFor(short.id, short.hlsUrl!);
                if (i == _index && controller != null) {
                  WidgetsBinding.instance.addPostFrameCallback((_) {
                    if (!mounted) return;
                    _paused ? _pool.pause(short.id) : _pool.play(short.id);
                    _pool.setMuted(short.id, _muted);
                  });
                }
                return _ReelItem(
                  short: short,
                  controller: controller,
                  muted: _muted,
                  paused: _paused,
                  onTogglePause: () {
                    if (controller == null) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text(
                            'Video is not available for this short.',
                          ),
                        ),
                      );
                      return;
                    }
                    setState(() => _paused = !_paused);
                    _paused ? _pool.pause(short.id) : _pool.play(short.id);
                  },
                  onToggleMute: () => setState(() {
                    _muted = !_muted;
                    _pool.setMuted(short.id, _muted);
                  }),
                  onLike: () => _interact((feed) => feed.toggleLike(short.id)),
                  onSave: () => _interact((feed) => feed.toggleSave(short.id)),
                  onFollow: short.troupe == null
                      ? null
                      : () => ref
                            .read(shortsFeedProvider.notifier)
                            .toggleFollow(short.id, short.troupe!.id),
                  onBlogs: () async {
                    for (final s in state.items) {
                      _pool.pause(s.id);
                    }
                    if (context.canPop()) {
                      context.pop();
                      return;
                    }
                    context.go('/shorts');
                  },
                );
              },
            ),
    );
  }
}

class _ReelItem extends StatelessWidget {
  const _ReelItem({
    required this.short,
    required this.controller,
    required this.muted,
    required this.paused,
    required this.onTogglePause,
    required this.onToggleMute,
    required this.onLike,
    required this.onSave,
    required this.onBlogs,
    this.onFollow,
  });
  final ShortModel short;
  final VideoController? controller;
  final bool muted, paused;
  final VoidCallback onTogglePause, onToggleMute, onLike, onSave, onBlogs;
  final VoidCallback? onFollow;
  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final troupe = short.troupe;
    Widget circle(IconData icon, String tooltip, VoidCallback onTap) =>
        Container(
          width: 40,
          height: 40,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: AppColors.brownDeep.withValues(alpha: .65),
          ),
          child: IconButton(
            tooltip: tooltip,
            onPressed: onTap,
            padding: EdgeInsets.zero,
            icon: Icon(icon, size: 22, color: Colors.white),
          ),
        );
    return Stack(
      fit: StackFit.expand,
      children: [
        if (controller != null)
          Video(
            controller: controller!,
            fit: BoxFit.cover,
            controls: NoVideoControls,
          )
        else if (short.posterUrl != null)
          Image.network(
            short.posterUrl!,
            fit: BoxFit.cover,
            errorBuilder: (_, _, _) =>
                const DesignImage('shorts_blogs', 0, radius: 0),
          )
        else
          const DesignImage('shorts_blogs', 0, radius: 0),
        Positioned(
          top: 0,
          left: 0,
          right: 0,
          height: 112,
          child: IgnorePointer(
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [
                    AppColors.brownDeep.withValues(alpha: .85),
                    Colors.transparent,
                  ],
                ),
              ),
            ),
          ),
        ),
        Positioned(
          bottom: 0,
          left: 0,
          right: 0,
          height: 288,
          child: IgnorePointer(
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.bottomCenter,
                  end: Alignment.topCenter,
                  colors: [
                    AppColors.brownDeep,
                    AppColors.brownDeep.withValues(alpha: .8),
                    Colors.transparent,
                  ],
                ),
              ),
            ),
          ),
        ),
        SafeArea(
          bottom: false,
          child: Column(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    circle(StitchIcons.arrow_back, 'Back to feed', onBlogs),
                    TextButton(
                      onPressed: onBlogs,
                      child: const Text(
                        'Back to feed',
                        style: TextStyle(color: Colors.white),
                      ),
                    ),
                    circle(
                      muted
                          ? StitchIcons.volume_off_rounded
                          : StitchIcons.volume_up_rounded,
                      'Toggle mute',
                      onToggleMute,
                    ),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 24),
                child: Container(
                  width: 64,
                  height: 64,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: AppColors.brownDeep.withValues(alpha: .65),
                    border: Border.all(
                      color: AppColors.amber.withValues(alpha: .7),
                    ),
                  ),
                  child: IconButton(
                    tooltip: 'Play or pause video',
                    onPressed: onTogglePause,
                    icon: Icon(
                      paused ? StitchIcons.play_arrow : StitchIcons.pause,
                      size: 34,
                      fill: 1,
                      color: AppColors.amber,
                    ),
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Column(
                  children: [
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          Expanded(
                            child: Padding(
                              padding: const EdgeInsets.only(bottom: 4),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  if (troupe != null)
                                    Wrap(
                                      spacing: 8,
                                      runSpacing: 8,
                                      crossAxisAlignment:
                                          WrapCrossAlignment.center,
                                      children: [
                                        Row(
                                          mainAxisSize: MainAxisSize.min,
                                          children: [
                                            Flexible(
                                              child: Text(
                                                troupe.name,
                                                style: t.titleMedium?.copyWith(
                                                  color: Colors.white,
                                                ),
                                              ),
                                            ),
                                            if (troupe.isVerified) ...[
                                              const SizedBox(width: 6),
                                              const Icon(
                                                StitchIcons.verified_rounded,
                                                size: 16,
                                                fill: 1,
                                                color: AppColors.success,
                                              ),
                                            ],
                                          ],
                                        ),
                                        if (onFollow != null)
                                          InkWell(
                                            onTap: onFollow,
                                            borderRadius: BorderRadius.circular(
                                              99,
                                            ),
                                            child: Container(
                                              padding:
                                                  const EdgeInsets.symmetric(
                                                    horizontal: 12,
                                                    vertical: 2,
                                                  ),
                                              decoration: BoxDecoration(
                                                borderRadius:
                                                    BorderRadius.circular(99),
                                                border: Border.all(
                                                  color: AppColors.amber,
                                                ),
                                                color: troupe.isFollowing
                                                    ? AppColors.amber
                                                    : null,
                                              ),
                                              child: Text(
                                                troupe.isFollowing
                                                    ? 'Following'
                                                    : 'Follow',
                                                style: t.labelSmall?.copyWith(
                                                  color: troupe.isFollowing
                                                      ? AppColors.ink
                                                      : AppColors.amber,
                                                ),
                                              ),
                                            ),
                                          ),
                                      ],
                                    ),
                                  const SizedBox(height: 8),
                                  Text(
                                    short.caption ?? 'Jatra Shorts',
                                    style: t.titleMedium?.copyWith(
                                      color: Colors.white,
                                    ),
                                  ),
                                  const SizedBox(height: 8),
                                  Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      const Icon(
                                        StitchIcons.music_note_rounded,
                                        size: 16,
                                        color: AppColors.amber,
                                      ),
                                      const SizedBox(width: 6),
                                      Text(
                                        'Original Stage Audio',
                                        style: t.bodySmall?.copyWith(
                                          color: Colors.white.withValues(
                                            alpha: .8,
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                ],
                              ),
                            ),
                          ),
                          const SizedBox(width: 12),
                          Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              _ReelAction(
                                icon: StitchIcons.favorite_border_rounded,
                                label: _count(short.likeCount),
                                onTap: onLike,
                                filled: short.isLiked,
                              ),
                              const SizedBox(height: 12),
                              _ReelAction(
                                icon: StitchIcons.chat_bubble_outline,
                                label: _count(short.commentCount ?? 0),
                                onTap: () => showCommentsModalSheet(
                                  context,
                                  endpoint: '/shorts/${short.id}/comments',
                                ),
                              ),
                              const SizedBox(height: 12),
                              _ReelAction(
                                icon: StitchIcons.share_outlined,
                                label: 'Share',
                                onTap: () => SharePlus.instance.share(
                                  ShareParams(
                                    text:
                                        short.caption ??
                                        'Jatra Shorts — Aditya Media',
                                  ),
                                ),
                              ),
                              const SizedBox(height: 12),
                              _ReelAction(
                                icon: StitchIcons.bookmark_border_rounded,
                                label: 'Save',
                                onTap: onSave,
                                filled: short.isSaved,
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 12),
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      child: controller == null
                          ? const LinearProgressIndicator(
                              value: 0,
                              minHeight: 4,
                              color: AppColors.amber,
                              backgroundColor: AppColors.brown,
                              borderRadius: BorderRadius.all(
                                Radius.circular(99),
                              ),
                            )
                          : StreamBuilder<Duration>(
                              stream: controller!.player.stream.position,
                              initialData: Duration.zero,
                              builder: (c, s) => LinearProgressIndicator(
                                value:
                                    controller!
                                            .player
                                            .state
                                            .duration
                                            .inMilliseconds ==
                                        0
                                    ? 0
                                    : ((s.data ?? Duration.zero)
                                                  .inMilliseconds /
                                              controller!
                                                  .player
                                                  .state
                                                  .duration
                                                  .inMilliseconds)
                                          .clamp(0, 1),
                                minHeight: 4,
                                color: AppColors.amber,
                                backgroundColor: AppColors.brown,
                                borderRadius: const BorderRadius.all(
                                  Radius.circular(99),
                                ),
                              ),
                            ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  String _count(int n) => n >= 1000000
      ? '${(n / 1000000).toStringAsFixed(1)}M'
      : n >= 1000
      ? '${(n / 1000).toStringAsFixed(1)}K'
      : '$n';
}

class _ReelAction extends StatelessWidget {
  const _ReelAction({
    required this.icon,
    required this.label,
    required this.onTap,
    this.filled = false,
  });
  final IconData icon;
  final String label;
  final VoidCallback onTap;
  final bool filled;
  @override
  Widget build(BuildContext context) => InkWell(
    onTap: onTap,
    child: Column(
      children: [
        LiquidGlass(
          dark: true,
          borderRadius: BorderRadius.circular(999),
          child: SizedBox(
            width: 44,
            height: 44,
            child: Icon(
              icon,
              size: 24,
              fill: filled ? 1 : 0,
              color: filled ? AppColors.amber : Colors.white,
            ),
          ),
        ),
        const SizedBox(height: 4),
        Text(
          label,
          style: Theme.of(context).textTheme.labelSmall
              ?.copyWith(color: Colors.white),
        ),
      ],
    ),
  );
}
