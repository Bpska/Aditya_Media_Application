import '../../core/theme/stitch_icons.dart';

import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:share_plus/share_plus.dart';
import 'package:intl/intl.dart';
import 'package:video_player/video_player.dart';

import '../../core/theme/app_colors.dart';
import '../../core/network/dio_client.dart';
import '../../data/models/article_model.dart';
import '../../providers/app_providers.dart';
import '../../providers/auth_controller.dart';
import '../../providers/article_reader_provider.dart';
import '../../providers/recent_activity_provider.dart';
import '../../widgets/design_widgets.dart';

class ArticleDetailScreen extends ConsumerStatefulWidget {
  const ArticleDetailScreen({super.key, required this.article});
  final ArticleModel article;
  @override
  ConsumerState<ArticleDetailScreen> createState() =>
      _ArticleDetailScreenState();
}

class _ArticleDetailScreenState extends ConsumerState<ArticleDetailScreen> {
  ArticleModel? _detail;
  String? _error;
  bool _saved = false;
  bool _savingBookmark = false;
  bool _liked = false;
  bool _liking = false;
  int? _likeCount;
  @override
  void initState() {
    super.initState();
    Future.microtask(_load);
  }

  Future<void> _load() async {
    try {
      final res = await ref
          .read(dioClientProvider)
          .dio
          .get('/articles/${Uri.encodeComponent(widget.article.slug)}');
      if (mounted) {
        setState(
          () => _detail = ArticleModel.fromJson(
            DioClient.unwrap(res) as Map<String, dynamic>,
          ),
        );
      }
      if (!mounted) return;
      if (ref.read(authControllerProvider).user != null) {
        await Future.wait([_loadBookmark(), _updateLike()]);
      }
    } catch (e) {
      if (mounted) {
        setState(() => _error = DioClient.toApiException(e).toString());
      }
    }
  }

  String get _bookmarkPath =>
      '/articles/${(_detail ?? widget.article).id}/bookmark';

  Future<void> _loadBookmark() async {
    try {
      final response = await ref.read(dioClientProvider).dio.get(_bookmarkPath);
      final data = DioClient.unwrap(response) as Map<String, dynamic>;
      if (mounted && !_savingBookmark) {
        setState(() => _saved = data['bookmarked'] == true);
      }
    } catch (_) {
      // A bookmark lookup failure should not prevent reading the article.
    }
  }

  Future<void> _updateLike({bool toggle = false}) async {
    if (ref.read(authControllerProvider).user == null) {
      if (toggle) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Sign in to like articles.')),
        );
      }
      return;
    }
    if (_liking || _detail == null) return;
    setState(() => _liking = true);
    try {
      final dio = ref.read(dioClientProvider).dio;
      final path = '/articles/${_detail!.id}/like';
      final result = toggle ? await dio.post(path) : await dio.get(path);
      final data = DioClient.unwrap(result) as Map<String, dynamic>;
      if (!mounted) return;
      setState(() {
        _liked = data['liked'] == true;
        _likeCount = data['likeCount'] as int?;
      });
      if (toggle) {
        ref.invalidate(recentActivityProvider);
        ref.invalidate(articleInteractionsProvider);
      }
    } catch (error) {
      if (mounted && toggle) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(DioClient.toApiException(error).message)),
        );
      }
    } finally {
      if (mounted) setState(() => _liking = false);
    }
  }

  Future<void> _bookmark() async {
    if (ref.read(authControllerProvider).user == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Sign in to save articles.')),
      );
      return;
    }
    if (_savingBookmark) return;
    setState(() => _savingBookmark = true);
    try {
      final dio = ref.read(dioClientProvider).dio;
      final response = _saved
          ? await dio.delete(_bookmarkPath)
          : await dio.put(_bookmarkPath);
      final data = DioClient.unwrap(response) as Map<String, dynamic>;
      if (mounted) {
        setState(() => _saved = data['bookmarked'] == true);
        ref.invalidate(recentActivityProvider);
        ref.invalidate(articleInteractionsProvider);
      }
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(DioClient.toApiException(error).toString())),
        );
      }
    } finally {
      if (mounted) setState(() => _savingBookmark = false);
    }
  }

  void _share() => SharePlus.instance.share(
    ShareParams(
      text: '${widget.article.title}\n${widget.article.summary ?? ''}',
    ),
  );
  String _plain(String value) => value
      .replaceAll(RegExp(r'</p>|<br\s*/?>', caseSensitive: false), '\n\n')
      .replaceAll(RegExp(r'<[^>]*>'), '')
      .replaceAll('&nbsp;', ' ')
      .replaceAll('&amp;', '&');
  List<Widget> _bodyContent(
    String html,
    TextStyle? textStyle,
    TextStyle? captionStyle,
  ) {
    final result = <Widget>[];
    void prose(String value) {
      for (final paragraph in _plain(
        value,
      ).split(RegExp(r'\n\s*\n')).where((p) => p.trim().isNotEmpty)) {
        if (result.isNotEmpty) result.add(const SizedBox(height: 16));
        result.add(Text(paragraph.trim(), style: textStyle));
      }
    }

    int end = 0;
    for (final figure in RegExp(
      r'<figure\b[^>]*>.*?</figure>',
      caseSensitive: false,
      dotAll: true,
    ).allMatches(html)) {
      prose(html.substring(end, figure.start));
      final src = RegExp(
        r'''<img[^>]+src=["']([^"']+)["']''',
        caseSensitive: false,
      ).firstMatch(figure[0]!);
      if (src != null) {
        if (result.isNotEmpty) result.add(const SizedBox(height: 16));
        result.add(
          ClipRRect(
            borderRadius: BorderRadius.circular(16),
            child: AspectRatio(
              aspectRatio: 16 / 9,
              child: Image.network(
                src[1]!,
                fit: BoxFit.cover,
                errorBuilder: (_, _, _) =>
                    const DesignImage('article_detail', 1, radius: 16),
              ),
            ),
          ),
        );
      }
      final caption = RegExp(
        r'<figcaption[^>]*>(.*?)</figcaption>',
        caseSensitive: false,
        dotAll: true,
      ).firstMatch(figure[0]!);
      if (caption != null) {
        result.add(const SizedBox(height: 8));
        result.add(Text(_plain(caption[1]!).trim(), style: captionStyle));
      }
      end = figure.end;
    }
    prose(html.substring(end));
    return result;
  }

  @override
  Widget build(BuildContext context) {
    final a = _detail ?? widget.article;
    final t = Theme.of(context).textTheme;
    final scale = ref.watch(articleFontScaleProvider);
    final font = ref.read(articleFontScaleProvider.notifier);
    final actionGap = MediaQuery.sizeOf(context).width < 360 ? 4.0 : 16.0;
    final body = (a.body ?? a.summary ?? '')
        .replaceAll(RegExp(r'</p>|<br\s*/?>', caseSensitive: false), '\n\n')
        .replaceAll(RegExp(r'<[^>]*>'), '')
        .replaceAll('&nbsp;', ' ')
        .replaceAll('&amp;', '&');
    final reading = (body.trim().split(RegExp(r'\s+')).length / 200)
        .ceil()
        .clamp(1, 99);
    return Scaffold(
      appBar: DesignHeader(
        'Company News',
        dark: true,
        actions: [
          IconButton(
            tooltip: 'Save article',
            onPressed: _savingBookmark || _detail == null ? null : _bookmark,
            icon: Icon(StitchIcons.bookmark, size: 22, fill: _saved ? 1 : 0),
          ),
          const SizedBox(width: 4),
          IconButton(
            tooltip: 'Share article',
            onPressed: _share,
            icon: const Icon(StitchIcons.share_outlined, size: 22),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 32),
        children: [
          AspectRatio(
            aspectRatio: 16 / 9,
            child: a.coverUrl == null
                ? const DesignImage('article_detail', 0, radius: 0)
                : Image.network(
                    a.coverUrl!,
                    fit: BoxFit.cover,
                    errorBuilder: (_, _, _) =>
                        const DesignImage('article_detail', 0, radius: 0),
                  ),
          ),
          const SizedBox(height: 24),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Wrap(
                  spacing: 8,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    Text(
                      (a.categoryLabel ?? 'News').toUpperCase(),
                      style: t.labelSmall?.copyWith(
                        color: AppColors.crimson,
                        letterSpacing: 1.1,
                      ),
                    ),
                    if (a.publishedAt != null)
                      Text(
                        '· ${DateFormat('MMM d, yyyy').format(a.publishedAt!)} · $reading min read',
                        style: t.bodySmall,
                      ),
                  ],
                ),
                const SizedBox(height: 12),
                Text(
                  a.title,
                  style: t.headlineMedium?.copyWith(fontSize: 22 * scale),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    const Icon(
                      StitchIcons.verified,
                      size: 18,
                      color: AppColors.success,
                      fill: 1,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        a.authorName ?? 'Aditya Editorial Desk',
                        style: t.labelSmall,
                      ),
                    ),
                  ],
                ),
                if (a.audioUrl case final url?) ...[
                  const SizedBox(height: 16),
                  _NarrationCard(url: url),
                ],
              ],
            ),
          ),
          const SizedBox(height: 24),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (_error != null)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 16),
                    child: Text(
                      _error!,
                      style: t.bodySmall?.copyWith(color: AppColors.error),
                    ),
                  ),
                if (body.isEmpty && _error == null)
                  const LinearProgressIndicator(color: AppColors.amber),
                ..._bodyContent(
                  a.body ?? a.summary ?? '',
                  t.bodyMedium?.copyWith(fontSize: 14 * scale),
                  t.bodySmall,
                ),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: SafeArea(
        top: false,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
          decoration: const BoxDecoration(
            border: Border(top: BorderSide(color: AppColors.outline)),
          ),
          child: Row(
            children: [
              Expanded(
                child: Row(
                  children: [
                    InkWell(
                      onTap: _liking ? null : () => _updateLike(toggle: true),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            StitchIcons.favorite_border_rounded,
                            size: 20,
                            fill: _liked ? 1 : 0,
                            color: _liked ? AppColors.crimson : AppColors.muted,
                          ),
                          const SizedBox(width: 6),
                          Text(
                            '${_likeCount ?? a.likeCount}',
                            style: t.labelSmall?.copyWith(
                              color: AppColors.muted,
                            ),
                          ),
                        ],
                      ),
                    ),
                    SizedBox(width: actionGap),
                    Container(
                      padding: const EdgeInsets.all(2),
                      decoration: BoxDecoration(
                        color: AppColors.card,
                        borderRadius: BorderRadius.circular(999),
                        border: Border.all(color: AppColors.outline),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          for (final control in [
                            ('A-', scale > .85 ? font.decrease : null),
                            ('A+', scale < 1.45 ? font.increase : null),
                          ])
                            InkWell(
                              onTap: control.$2,
                              borderRadius: BorderRadius.circular(99),
                              child: Padding(
                                padding: EdgeInsets.symmetric(
                                  horizontal:
                                      MediaQuery.sizeOf(context).width < 360
                                      ? 6
                                      : 10,
                                  vertical: 2,
                                ),
                                child: Text(control.$1, style: t.labelSmall),
                              ),
                            ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 12),
              FilledButton.icon(
                style: FilledButton.styleFrom(
                  backgroundColor: AppColors.success,
                  foregroundColor: AppColors.ink,
                  minimumSize: const Size(0, 34),
                  padding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 8,
                  ),
                  tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                  textStyle: t.labelSmall,
                  shape: const StadiumBorder(),
                ),
                onPressed: _share,
                icon: const Icon(StitchIcons.share, size: 18),
                label: const Text('Share'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _NarrationCard extends StatefulWidget {
  const _NarrationCard({required this.url});
  final String url;
  @override
  State<_NarrationCard> createState() => _NarrationCardState();
}

class _NarrationCardState extends State<_NarrationCard> {
  VideoPlayerController? _controller;
  @override
  void initState() {
    super.initState();
    _open();
  }

  @override
  void didUpdateWidget(_NarrationCard old) {
    super.didUpdateWidget(old);
    if (old.url != widget.url) _open();
  }

  Future<void> _open() async {
    final old = _controller;
    final next = VideoPlayerController.networkUrl(Uri.parse(widget.url));
    _controller = next;
    old?.dispose();
    try {
      await next.initialize();
      if (mounted) setState(() {});
    } catch (_) {}
  }

  @override
  void dispose() {
    _controller?.dispose();
    super.dispose();
  }

  String _format(Duration d) =>
      '${d.inMinutes.toString().padLeft(2, '0')}:${(d.inSeconds % 60).toString().padLeft(2, '0')}';

  @override
  Widget build(BuildContext context) {
    final c = _controller;
    final t = Theme.of(context).textTheme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: AppColors.card,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: AppColors.outline),
      ),
      child: c == null
          ? const SizedBox.shrink()
          : ValueListenableBuilder<VideoPlayerValue>(
              valueListenable: c,
              builder: (context, value, _) {
                final dur = value.duration;
                final pos = value.position;
                return Row(
                  children: [
                    Container(
                      width: 36,
                      height: 36,
                      decoration: const BoxDecoration(
                        shape: BoxShape.circle,
                        color: AppColors.amber,
                      ),
                      child: IconButton(
                        tooltip: 'Listen to Article',
                        padding: EdgeInsets.zero,
                        onPressed: !value.isInitialized
                            ? null
                            : () => value.isPlaying ? c.pause() : c.play(),
                        icon: Icon(
                          value.isPlaying
                              ? StitchIcons.pause
                              : StitchIcons.play_arrow,
                          size: 20,
                          fill: 1,
                          color: AppColors.ink,
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    'Listen to Article',
                                    style: t.labelSmall,
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Text(
                                  value.isInitialized
                                      ? '${_format(pos)} / ${_format(dur)}'
                                      : 'Loading…',
                                  style: t.bodySmall,
                                ),
                              ],
                            ),
                            const SizedBox(height: 4),
                            LinearProgressIndicator(
                              value: dur.inMilliseconds == 0
                                  ? 0
                                  : (pos.inMilliseconds / dur.inMilliseconds)
                                      .clamp(0, 1),
                              minHeight: 6,
                              color: AppColors.amber,
                              backgroundColor: AppColors.n100,
                              borderRadius: const BorderRadius.all(
                                Radius.circular(99),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                );
              },
            ),
    );
  }
}
