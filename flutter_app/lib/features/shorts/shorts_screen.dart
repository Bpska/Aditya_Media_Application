import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:video_player/video_player.dart';

import '../../core/config/env.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/stitch_icons.dart';
import '../../data/models/short_model.dart';
import '../../providers/app_providers.dart';
import '../../providers/auth_controller.dart';
import '../../providers/shorts_provider.dart';
import '../../widgets/async_views.dart';
import '../../widgets/comments_section.dart';
import '../../widgets/design_widgets.dart';
import '../../widgets/share_text.dart';
import 'reel_controller_pool.dart';

class ShortsScreen extends ConsumerStatefulWidget {
  const ShortsScreen({super.key, this.initialId});
  final String? initialId;
  @override
  ConsumerState<ShortsScreen> createState() => _ShortsScreenState();
}

class _ShortsScreenState extends ConsumerState<ShortsScreen> {
  final _pool = ReelControllerPool(preloadWindow: 3);
  final _scroll = ScrollController();
  bool _muted = false;
  bool _paused = false;
  double _playbackSpeed = 1.0;
  bool _controlsVisible = true;
  bool _fullscreen = false;
  String? _autoLandscapedId;
  VideoPlayerController? _observedController;
  VoidCallback? _observedListener;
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
    if (index < 0 && widget.initialId != null) {
      _opening = true;
      Future.microtask(_openInitial);
    } else if (items.isNotEmpty) {
      Future.microtask(() => _activateIndex(items, _index));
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
      _activateIndex(items, _index);
    } catch (error) {
      if (mounted) _openError = '$error';
    } finally {
      if (mounted) setState(() => _opening = false);
    }
  }

  void _activateIndex(List<ShortModel> items, int i) {
    if (i < 0 || i >= items.length) return;
    setState(() {
      _index = i;
      _paused = false;
      _controlsVisible = true;
    });
    _pool.reconcile([for (final s in items) s.id], i);
    final current = items[i];
    if (current.hlsUrl != null) {
      _pool.controllerFor(
        current.id,
        current.hlsUrl!,
        autoPlay: true,
        muted: _muted,
      );
      _pool.play(current.id);
      _pool.setMuted(current.id, _muted);
    }
    for (int k = 0; k < items.length; k++) {
      if (k != i) _pool.pause(items[k].id);
    }
    ref.read(shortsFeedProvider.notifier).fetchCommentCount(current.id);
    if (i >= items.length - 3) ref.read(shortsFeedProvider.notifier).loadMore();
  }

  Future<void> _setFullscreen(bool next) async {
    if (_fullscreen == next) return;
    if (mounted) setState(() => _fullscreen = next);
    if (next) {
      await SystemChrome.setEnabledSystemUIMode(SystemUiMode.immersiveSticky);
      await SystemChrome.setPreferredOrientations([
        DeviceOrientation.landscapeLeft,
        DeviceOrientation.landscapeRight,
      ]);
    } else {
      await SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
      await SystemChrome.setPreferredOrientations([
        DeviceOrientation.portraitUp,
      ]);
    }
  }

  static const _speeds = [0.5, 1.0, 1.25, 1.5, 2.0];

  Future<void> _cycleSpeed(VideoPlayerController? controller) async {
    final nextIdx = (_speeds.indexOf(_playbackSpeed) + 1) % _speeds.length;
    final next = _speeds[nextIdx];
    setState(() => _playbackSpeed = next);
    if (controller != null && controller.value.isInitialized) {
      await controller.setPlaybackSpeed(next);
    }
  }

  Future<void> _seekBy(VideoPlayerController? controller, int seconds) async {
    if (controller == null || !controller.value.isInitialized) return;
    final dur = controller.value.duration;
    final target = controller.value.position + Duration(seconds: seconds);
    final clamped = target < Duration.zero
        ? Duration.zero
        : (dur > Duration.zero && target > dur ? dur : target);
    await controller.seekTo(clamped);
  }

  void _shareShort(BuildContext btnCtx, ShortModel short) {
    ref.read(dioClientProvider).dio.post('/shorts/${short.id}/share').ignore();
    final title = short.caption?.trim().isNotEmpty == true
        ? short.caption!.trim()
        : 'Aditya Media Video';
    final videoLink = '${Env.websiteBaseUrl}/videos?v=${short.id}';
    final shareBody = [
      title,
      '',
      'Watch Video: $videoLink',
      if (short.hlsUrl != null) 'Direct Link: ${short.hlsUrl}',
      'Download Aditya Media App: ${Env.appDownloadUrl}',
    ].join('\n');
    shareText(btnCtx, shareBody, title: title);
  }

  Future<void> _toggleFullscreen() => _setFullscreen(!_fullscreen);

  void _attachOrientationListener(
    String shortId,
    VideoPlayerController? controller,
  ) {
    if (_observedController == controller && _autoLandscapedId == shortId) {
      return;
    }
    if (_observedController != null && _observedListener != null) {
      _observedController!.removeListener(_observedListener!);
    }
    _observedController = controller;
    _observedListener = null;
    if (controller == null) return;

    void check() {
      if (!mounted) return;
      final v = controller.value;
      if (!v.isInitialized) return;
      if (_autoLandscapedId == shortId) return;
      _autoLandscapedId = shortId;
      if (v.aspectRatio > 1.05 && !_fullscreen) {
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (mounted) _setFullscreen(true);
        });
      }
    }

    _observedListener = check;
    controller.addListener(check);
    check();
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
    if (_observedController != null && _observedListener != null) {
      _observedController!.removeListener(_observedListener!);
    }
    SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
    SystemChrome.setPreferredOrientations([DeviceOrientation.portraitUp]);
    _scroll.dispose();
    _pool.disposeAll();
    super.dispose();
  }

  void _back() {
    if (_fullscreen) {
      _toggleFullscreen();
      return;
    }
    for (final s in ref.read(shortsFeedProvider).items) {
      _pool.pause(s.id);
    }
    if (context.canPop()) {
      context.pop();
      return;
    }
    context.go('/shorts');
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(shortsFeedProvider);
    final items = state.items;
    final safeIndex = items.isEmpty ? 0 : _index.clamp(0, items.length - 1);
    final short = items.isEmpty ? null : items[safeIndex];
    final controller = short?.hlsUrl == null
        ? null
        : _pool.controllerFor(
            short!.id,
            short.hlsUrl!,
            autoPlay: !_paused,
            muted: _muted,
          );
    if (short != null) {
      _attachOrientationListener(short.id, controller);
    }

    final theme = Theme.of(context);
    final t = theme.textTheme;
    final isDark = theme.brightness == Brightness.dark;

    if (_opening || state.isLoading) {
      return const Scaffold(body: LoadingView());
    }
    if (_openError != null) {
      return Scaffold(
        body: ErrorView(message: _openError!, onRetry: _openInitial),
      );
    }
    if (state.error != null && items.isEmpty) {
      return Scaffold(
        body: ErrorView(
          message: state.error!,
          onRetry: () => ref.read(shortsFeedProvider.notifier).load(),
        ),
      );
    }
    if (short == null) {
      return const Scaffold(
        body: DesignEmpty(
          'No videos available',
          'New community videos will appear here.',
          icon: StitchIcons.smart_display,
        ),
      );
    }

    final playerBox = _YouTubePlayerBox(
      short: short,
      controller: controller,
      muted: _muted,
      paused: _paused,
      playbackSpeed: _playbackSpeed,
      controlsVisible: _controlsVisible,
      fullscreen: _fullscreen,
      onBack: _back,
      onToggleControls: () =>
          setState(() => _controlsVisible = !_controlsVisible),
      onTogglePause: () {
        if (controller == null) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Video is not available.')),
          );
          return;
        }
        setState(() => _paused = !_paused);
        _paused ? _pool.pause(short.id) : _pool.play(short.id);
      },
      onSeekBackward: () => _seekBy(controller, -10),
      onSeekForward: () => _seekBy(controller, 10),
      onCycleSpeed: () => _cycleSpeed(controller),
      onShare: (btnCtx) => _shareShort(btnCtx, short),
      onToggleMute: () => setState(() {
        _muted = !_muted;
        _pool.setMuted(short.id, _muted);
      }),
      onToggleFullscreen: _toggleFullscreen,
    );

    if (_fullscreen) {
      return PopScope(
        canPop: false,
        onPopInvokedWithResult: (didPop, _) {
          if (!didPop) _toggleFullscreen();
        },
        child: Scaffold(
          backgroundColor: Colors.black,
          body: Center(child: playerBox),
        ),
      );
    }

    final troupe = short.troupe;
    final upNext = [
      for (int i = 0; i < items.length; i++)
        if (i != safeIndex) (i, items[i]),
    ];

    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      body: SafeArea(
        child: Column(
          children: [
            AspectRatio(aspectRatio: 16 / 9, child: playerBox),
            Expanded(
              child: ListView(
                controller: _scroll,
                padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
                children: [
                  Text(
                    short.caption?.trim().isNotEmpty == true
                        ? short.caption!.trim()
                        : 'Community Video',
                    style: t.titleLarge?.copyWith(
                      fontWeight: FontWeight.w800,
                      height: 1.25,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    '${_count(short.viewCount)} views',
                    style: t.bodySmall?.copyWith(color: AppColors.muted),
                  ),
                  const SizedBox(height: 14),
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: [
                        _ActionChipButton(
                          icon: short.isLiked
                              ? Icons.thumb_up_rounded
                              : Icons.thumb_up_outlined,
                          label: _count(short.likeCount),
                          active: short.isLiked,
                          onTap: () => _interact((f) => f.toggleLike(short.id)),
                        ),
                        const SizedBox(width: 8),
                        _ActionChipButton(
                          icon: StitchIcons.chat_bubble_outline,
                          label: '${_count(short.commentCount ?? 0)} Comments',
                          onTap: () => showCommentsModalSheet(
                            context,
                            endpoint: '/shorts/${short.id}/comments',
                          ),
                        ),
                        const SizedBox(width: 8),
                        Builder(
                          builder: (btnCtx) => _ActionChipButton(
                            icon: StitchIcons.share_outlined,
                            label: 'Share',
                            onTap: () => _shareShort(btnCtx, short),
                          ),
                        ),
                        const SizedBox(width: 8),
                        _ActionChipButton(
                          icon: short.isSaved
                              ? Icons.bookmark_rounded
                              : Icons.bookmark_border_rounded,
                          label: short.isSaved ? 'Saved' : 'Save',
                          active: short.isSaved,
                          onTap: () => _interact((f) => f.toggleSave(short.id)),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 14),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 12,
                    ),
                    decoration: BoxDecoration(
                      color: isDark
                          ? theme.colorScheme.surfaceContainerHighest
                          : const Color(0xFFF3F6FA),
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Row(
                      children: [
                        CircleAvatar(
                          radius: 20,
                          backgroundColor: theme.colorScheme.primary.withValues(
                            alpha: .15,
                          ),
                          child: Icon(
                            Icons.tv_rounded,
                            color: theme.colorScheme.primary,
                            size: 20,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Flexible(
                                    child: Text(
                                      troupe?.name ?? 'Aditya Media',
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: t.titleMedium?.copyWith(
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                  ),
                                  if (troupe?.isVerified ?? true) ...[
                                    const SizedBox(width: 5),
                                    const Icon(
                                      StitchIcons.verified_rounded,
                                      size: 15,
                                      fill: 1,
                                      color: AppColors.success,
                                    ),
                                  ],
                                ],
                              ),
                              if (troupe?.district?.isNotEmpty == true)
                                Text(
                                  troupe!.district!,
                                  style: t.bodySmall?.copyWith(
                                    color: AppColors.muted,
                                  ),
                                ),
                            ],
                          ),
                        ),
                        if (troupe != null)
                          FilledButton(
                            onPressed: () => ref
                                .read(shortsFeedProvider.notifier)
                                .toggleFollow(short.id, troupe.id),
                            style: FilledButton.styleFrom(
                              backgroundColor: troupe.isFollowing
                                  ? theme.colorScheme.surfaceContainerHighest
                                  : theme.colorScheme.primary,
                              foregroundColor: troupe.isFollowing
                                  ? theme.colorScheme.onSurface
                                  : Colors.white,
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(20),
                              ),
                              padding: const EdgeInsets.symmetric(
                                horizontal: 16,
                                vertical: 8,
                              ),
                            ),
                            child: Text(
                              troupe.isFollowing ? 'Following' : 'Follow',
                            ),
                          ),
                      ],
                    ),
                  ),
                  if (upNext.isNotEmpty) ...[
                    const SizedBox(height: 20),
                    Text(
                      'Up next',
                      style: t.titleMedium?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 10),
                    for (final (idx, item) in upNext)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(14),
                          onTap: () {
                            _activateIndex(items, idx);
                            if (_scroll.hasClients) {
                              _scroll.animateTo(
                                0,
                                duration: const Duration(milliseconds: 250),
                                curve: Curves.easeOut,
                              );
                            }
                          },
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              ClipRRect(
                                borderRadius: BorderRadius.circular(10),
                                child: SizedBox(
                                  width: 144,
                                  height: 82,
                                  child: ColoredBox(
                                    color: Colors.black,
                                    child: Stack(
                                      fit: StackFit.expand,
                                      children: [
                                        if (item.posterUrl != null)
                                          Image.network(
                                            item.posterUrl!,
                                            fit: BoxFit.cover,
                                            errorBuilder: (_, _, _) =>
                                                const DesignImage(
                                                  'shorts_blogs',
                                                  0,
                                                  radius: 0,
                                                ),
                                          )
                                        else
                                          const DesignImage(
                                            'shorts_blogs',
                                            0,
                                            radius: 0,
                                          ),
                                        const Center(
                                          child: CircleAvatar(
                                            radius: 16,
                                            backgroundColor: Colors.black54,
                                            child: Icon(
                                              Icons.play_arrow_rounded,
                                              color: Colors.white,
                                              size: 20,
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      item.caption?.trim().isNotEmpty == true
                                          ? item.caption!.trim()
                                          : 'Community Video',
                                      maxLines: 2,
                                      overflow: TextOverflow.ellipsis,
                                      style: t.titleSmall?.copyWith(
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                    const SizedBox(height: 4),
                                    Text(
                                      item.troupe?.name ?? 'Aditya Media',
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: t.bodySmall?.copyWith(
                                        color: AppColors.muted,
                                      ),
                                    ),
                                    Text(
                                      '${_count(item.viewCount)} views',
                                      style: t.labelSmall?.copyWith(
                                        color: AppColors.muted,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  String _count(int n) => n >= 1000000
      ? '${(n / 1000000).toStringAsFixed(1)}M'
      : n >= 1000
      ? '${(n / 1000).toStringAsFixed(1)}K'
      : '$n';
}

class _YouTubePlayerBox extends StatelessWidget {
  const _YouTubePlayerBox({
    required this.short,
    required this.controller,
    required this.muted,
    required this.paused,
    required this.playbackSpeed,
    required this.controlsVisible,
    required this.fullscreen,
    required this.onBack,
    required this.onToggleControls,
    required this.onTogglePause,
    required this.onSeekBackward,
    required this.onSeekForward,
    required this.onCycleSpeed,
    required this.onShare,
    required this.onToggleMute,
    required this.onToggleFullscreen,
  });

  final ShortModel short;
  final VideoPlayerController? controller;
  final bool muted;
  final bool paused;
  final double playbackSpeed;
  final bool controlsVisible;
  final bool fullscreen;
  final VoidCallback onBack;
  final VoidCallback onToggleControls;
  final VoidCallback onTogglePause;
  final VoidCallback onSeekBackward;
  final VoidCallback onSeekForward;
  final VoidCallback onCycleSpeed;
  final void Function(BuildContext) onShare;
  final VoidCallback onToggleMute;
  final VoidCallback onToggleFullscreen;

  String _fmt(Duration d) {
    final m = d.inMinutes.remainder(60).toString().padLeft(2, '0');
    final s = d.inSeconds.remainder(60).toString().padLeft(2, '0');
    return d.inHours > 0 ? '${d.inHours}:$m:$s' : '$m:$s';
  }

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onToggleControls,
      child: ColoredBox(
        color: Colors.black,
        child: Stack(
          fit: StackFit.expand,
          children: [
            if (controller != null)
              ValueListenableBuilder<VideoPlayerValue>(
                valueListenable: controller!,
                builder: (context, value, _) {
                  if (!value.isInitialized) {
                    return Stack(
                      fit: StackFit.expand,
                      children: [
                        if (short.posterUrl != null)
                          Image.network(
                            short.posterUrl!,
                            fit: BoxFit.contain,
                            errorBuilder: (_, _, _) => const SizedBox.shrink(),
                          ),
                        const Center(
                          child: CircularProgressIndicator(color: Colors.white),
                        ),
                      ],
                    );
                  }
                  final ratio = value.aspectRatio > 0
                      ? value.aspectRatio
                      : (16 / 9);
                  return Center(
                    child: AspectRatio(
                      aspectRatio: ratio,
                      child: VideoPlayer(controller!),
                    ),
                  );
                },
              )
            else if (short.posterUrl != null)
              Image.network(
                short.posterUrl!,
                fit: BoxFit.contain,
                errorBuilder: (_, _, _) =>
                    const DesignImage('shorts_blogs', 0, radius: 0),
              )
            else
              const DesignImage('shorts_blogs', 0, radius: 0),
            if (controlsVisible)
              Container(
                decoration: const BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [
                      Colors.black54,
                      Colors.transparent,
                      Colors.black54,
                    ],
                  ),
                ),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 4,
                      ),
                      child: Row(
                        children: [
                          IconButton(
                            onPressed: onBack,
                            icon: const Icon(
                              Icons.arrow_back_rounded,
                              color: Colors.white,
                            ),
                          ),
                          const Spacer(),
                          TextButton(
                            onPressed: onCycleSpeed,
                            style: TextButton.styleFrom(
                              foregroundColor: Colors.white,
                              backgroundColor: Colors.black45,
                              minimumSize: const Size(44, 30),
                              padding: const EdgeInsets.symmetric(
                                horizontal: 10,
                                vertical: 4,
                              ),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(16),
                              ),
                            ),
                            child: Text(
                              '${playbackSpeed == playbackSpeed.roundToDouble() ? playbackSpeed.toInt() : playbackSpeed}x',
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                          const SizedBox(width: 4),
                          Builder(
                            builder: (btnCtx) => IconButton(
                              tooltip: 'Share video',
                              onPressed: () => onShare(btnCtx),
                              icon: const Icon(
                                StitchIcons.share_outlined,
                                color: Colors.white,
                                size: 21,
                              ),
                            ),
                          ),
                          IconButton(
                            onPressed: onToggleMute,
                            icon: Icon(
                              muted
                                  ? StitchIcons.volume_off_rounded
                                  : StitchIcons.volume_up_rounded,
                              color: Colors.white,
                            ),
                          ),
                          IconButton(
                            onPressed: onToggleFullscreen,
                            icon: Icon(
                              fullscreen
                                  ? Icons.fullscreen_exit_rounded
                                  : Icons.fullscreen_rounded,
                              color: Colors.white,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        IconButton(
                          tooltip: 'Rewind 10 seconds',
                          onPressed: onSeekBackward,
                          iconSize: 32,
                          icon: const CircleAvatar(
                            radius: 22,
                            backgroundColor: Colors.black45,
                            child: Icon(
                              Icons.replay_10_rounded,
                              color: Colors.white,
                              size: 24,
                            ),
                          ),
                        ),
                        const SizedBox(width: 24),
                        IconButton(
                          tooltip: 'Play or pause',
                          onPressed: onTogglePause,
                          iconSize: 56,
                          icon: CircleAvatar(
                            radius: 30,
                            backgroundColor: Colors.black54,
                            child: Icon(
                              paused
                                  ? Icons.play_arrow_rounded
                                  : Icons.pause_rounded,
                              color: Colors.white,
                              size: 36,
                            ),
                          ),
                        ),
                        const SizedBox(width: 24),
                        IconButton(
                          tooltip: 'Forward 10 seconds',
                          onPressed: onSeekForward,
                          iconSize: 32,
                          icon: const CircleAvatar(
                            radius: 22,
                            backgroundColor: Colors.black45,
                            child: Icon(
                              Icons.forward_10_rounded,
                              color: Colors.white,
                              size: 24,
                            ),
                          ),
                        ),
                      ],
                    ),
                    if (controller != null)
                      ValueListenableBuilder<VideoPlayerValue>(
                        valueListenable: controller!,
                        builder: (context, value, _) {
                          final pos = value.position;
                          final dur = value.duration;
                          final maxMs = dur.inMilliseconds > 0
                              ? dur.inMilliseconds
                              : 1;
                          final valMs = pos.inMilliseconds
                              .clamp(0, maxMs)
                              .toDouble();
                          return Padding(
                            padding: const EdgeInsets.fromLTRB(12, 0, 12, 4),
                            child: Row(
                              children: [
                                Text(
                                  _fmt(pos),
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 11,
                                  ),
                                ),
                                Expanded(
                                  child: SliderTheme(
                                    data: SliderTheme.of(context).copyWith(
                                      trackHeight: 2.5,
                                      thumbShape: const RoundSliderThumbShape(
                                        enabledThumbRadius: 6,
                                      ),
                                    ),
                                    child: Slider(
                                      value: valMs,
                                      min: 0,
                                      max: maxMs.toDouble(),
                                      activeColor: const Color(0xFFFF0033),
                                      inactiveColor: Colors.white30,
                                      onChanged: (v) => controller!.seekTo(
                                        Duration(milliseconds: v.round()),
                                      ),
                                    ),
                                  ),
                                ),
                                Text(
                                  _fmt(dur),
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 11,
                                  ),
                                ),
                              ],
                            ),
                          );
                        },
                      )
                    else
                      const SizedBox(height: 16),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _ActionChipButton extends StatelessWidget {
  const _ActionChipButton({
    required this.icon,
    required this.label,
    required this.onTap,
    this.active = false,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;
  final bool active;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    return Material(
      color: active
          ? theme.colorScheme.primary.withValues(alpha: .14)
          : (isDark
                ? theme.colorScheme.surfaceContainerHighest
                : const Color(0xFFF1F5F9)),
      borderRadius: BorderRadius.circular(20),
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                icon,
                size: 18,
                color: active
                    ? theme.colorScheme.primary
                    : theme.colorScheme.onSurface,
              ),
              const SizedBox(width: 6),
              Text(
                label,
                style: theme.textTheme.labelMedium?.copyWith(
                  fontWeight: FontWeight.w700,
                  color: active
                      ? theme.colorScheme.primary
                      : theme.colorScheme.onSurface,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
