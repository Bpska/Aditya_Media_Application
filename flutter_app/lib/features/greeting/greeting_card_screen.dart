import '../../core/theme/stitch_icons.dart';

import 'dart:async';
import 'dart:io';

import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:path_provider/path_provider.dart';
import 'package:screenshot/screenshot.dart';
import 'package:share_plus/share_plus.dart';

import 'package:cached_network_image/cached_network_image.dart';
import '../../core/config/env.dart';
import '../../core/theme/app_colors.dart';
import '../../providers/auth_controller.dart';
import '../../providers/app_providers.dart';
import '../../widgets/design_widgets.dart';
import '../home/home_screen.dart' show homeSettingsProvider;

typedef GreetingTemplate = ({
  String key,
  String label,
  String greeting,
  String? imageUrl,
});

final greetingTemplatesProvider =
    FutureProvider.autoDispose<List<GreetingTemplate>>((ref) async {
      final items = await ref
          .watch(greetingRepositoryProvider)
          .activeTemplates();
      return items
          .map(
            (item) => (
              key: item['key'] as String,
              label: item['label'] as String,
              greeting: item['greeting'] as String,
              imageUrl: Env.mediaUrl(item['imageUrl'] as String?),
            ),
          )
          .toList();
    });

class GreetingCardScreen extends ConsumerStatefulWidget {
  const GreetingCardScreen({super.key});
  @override
  ConsumerState<GreetingCardScreen> createState() => _GreetingCardScreenState();
}

class _GreetingCardScreenState extends ConsumerState<GreetingCardScreen> {
  final _capture = ScreenshotController();
  final _name = TextEditingController();
  final _message = TextEditingController(text: _messages[0]);
  int _occasion = 0;
  bool _busy = false;
  List<GreetingTemplate>? _published;
  bool _messageEdited = false;
  bool _hasSelection = false;
  static const _occasions = [
    'Rath Yatra Wishes',
    'Raja Festival',
    'Jatra Premiere',
  ];
  static const _messages = [
    'Wishing you joy, prosperity, and divine blessings!',
    'May this Raja bring warmth, laughter, and celebration!',
    'Join us tonight for a grand stage performance!',
  ];
  @override
  void initState() {
    super.initState();
    _name.text = ref.read(authControllerProvider).user?.name ?? '';
  }

  @override
  void dispose() {
    _name.dispose();
    _message.dispose();
    super.dispose();
  }

  void _reset() => setState(() {
    _occasion = 0;
    _hasSelection = false;
    _messageEdited = false;
    _message.text = _defaultMessage;
    _name.text = ref.read(authControllerProvider).user?.name ?? '';
  });
  String get _defaultMessage =>
      _published?.elementAtOrNull(_occasion)?.greeting ?? _messages[_occasion];
  String get _renderedMessage => _message.text.replaceAll(
    '{name}',
    _name.text.trim().isEmpty ? 'Aditya Media' : _name.text.trim(),
  );

  void _updateTemplates(List<GreetingTemplate> items) {
    final selectedKey = _published?.elementAtOrNull(_occasion)?.key;
    final next = items.indexWhere((template) => template.key == selectedKey);
    setState(() {
      _published = items;
      _occasion = next < 0 ? 0 : next;
      if (!_messageEdited && (!_hasSelection || next < 0)) {
        _message.text = _defaultMessage;
      }
    });
  }

  Future<void> _share() async {
    setState(() => _busy = true);
    try {
      FocusScope.of(context).unfocus();
      final bytes = await _capture.capture(pixelRatio: 3);
      if (bytes == null) throw Exception('Could not render the greeting card.');
      final dir = await getTemporaryDirectory();
      final f = File(
        '${dir.path}/aditya_greeting_${DateTime.now().millisecondsSinceEpoch}.png',
      );
      await f.writeAsBytes(bytes);
      await SharePlus.instance.share(
        ShareParams(files: [XFile(f.path)], text: _renderedMessage),
      );
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final settings = ref.watch(homeSettingsProvider).asData?.value ?? const {};
    final rawBanners = settings['festival.heroImages'];
    final festivalBanners = <String>[
      if (rawBanners is List)
        for (final item in rawBanners)
          if (Env.mediaUrl(item as String?) case final String u) u,
    ];
    ref.listen(greetingTemplatesProvider, (_, next) {
      next.whenData(_updateTemplates);
    });
    if (_published?.isEmpty == true) {
      return Scaffold(
        appBar: const DesignHeader('Greeting Card Studio', dark: false),
        body: DesignEmpty(
          'No greeting templates',
          'Published occasions will appear here.',
          action: DesignButton(
            'Refresh',
            onPressed: () => ref.invalidate(greetingTemplatesProvider),
          ),
        ),
      );
    }
    return Scaffold(
      appBar: DesignHeader(
        'Greeting Card Studio',
        dark: false,
        actions: [
          IconButton(
            tooltip: 'Reset card',
            onPressed: _reset,
            icon: const Icon(StitchIcons.refresh, size: 20),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(homeSettingsProvider);
          ref.invalidate(greetingTemplatesProvider);
          await ref
              .read(greetingTemplatesProvider.future)
              .then<void>((_) {}, onError: (Object _) {});
        },
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: designListPadding,
          children: [
            if (festivalBanners.isNotEmpty) ...[
              _FestivalBannerSlider(images: festivalBanners),
              const SizedBox(height: 16),
            ],
            Screenshot(
              controller: _capture,
              child: ClipRRect(
                borderRadius: BorderRadius.circular(20),
                child: Stack(
                  children: [
                    if (_published?.elementAtOrNull(_occasion)?.imageUrl
                        case final String bgUrl)
                      Positioned.fill(
                        child: CachedNetworkImage(
                          imageUrl: bgUrl,
                          fit: BoxFit.cover,
                          errorWidget: (_, _, _) =>
                              const ColoredBox(color: AppColors.brownDeep),
                        ),
                      )
                    else
                      const Positioned.fill(
                        child: ColoredBox(color: AppColors.brownDeep),
                      ),
                    Positioned.fill(
                      child: DecoratedBox(
                        decoration: BoxDecoration(
                          color: Colors.black.withValues(
                            alpha:
                                _published
                                        ?.elementAtOrNull(_occasion)
                                        ?.imageUrl !=
                                    null
                                ? 0.45
                                : 0.0,
                          ),
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(
                            color: AppColors.amber.withValues(alpha: 0.45),
                          ),
                        ),
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.all(24),
                      child: Column(
                        children: [
                          Container(
                            width: 56,
                            height: 56,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              border: Border.all(
                                color: AppColors.amber,
                                width: 2,
                              ),
                            ),
                            child: const DesignImage(
                              'greeting_card_studio',
                              0,
                              radius: 99,
                            ),
                          ),
                          const SizedBox(height: 12),
                          Text(
                            (_published?.elementAtOrNull(_occasion)?.label ??
                                    _occasions[_occasion])
                                .toUpperCase(),
                            style: t.labelSmall?.copyWith(
                              color: AppColors.amber,
                              letterSpacing: 1,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            _message.text.trim().isEmpty
                                ? 'Wishing you a wonderful celebration!'
                                : _renderedMessage,
                            style: t.headlineSmall?.copyWith(
                              color: Colors.white,
                            ),
                            textAlign: TextAlign.center,
                          ),
                          const SizedBox(height: 12),
                          Text(
                            'From ${_name.text.trim().isEmpty ? 'Aditya Media' : _name.text.trim()}',
                            style: t.bodySmall?.copyWith(
                              color: Colors.white.withValues(alpha: .85),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 24),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 4),
              child: Text(
                'OCCASION',
                style: t.labelSmall?.copyWith(color: AppColors.muted),
              ),
            ),
            const SizedBox(height: 8),
            DesignTabs(
              labels:
                  _published?.map((template) => template.label).toList() ??
                  const ['Rath Yatra', 'Raja', 'Premiere'],
              gap: 8,
              selected: _occasion,
              onSelected: (i) => setState(() {
                _occasion = i;
                _hasSelection = true;
                _messageEdited = false;
                _message.text = _defaultMessage;
              }),
            ),
            const SizedBox(height: 24),
            Text('Your Name', style: t.labelSmall),
            const SizedBox(height: 6),
            TextField(
              controller: _name,
              style: t.bodyMedium,
              onChanged: (_) => setState(() {}),
              maxLength: 80,
              decoration: const InputDecoration(
                hintText: 'Your name',
                counterText: '',
              ),
            ),
            const SizedBox(height: 12),
            Text('Greeting Message', style: t.labelSmall),
            const SizedBox(height: 6),
            TextField(
              controller: _message,
              style: t.bodyMedium,
              onChanged: (_) => setState(() => _messageEdited = true),
              minLines: 3,
              maxLines: 5,
              maxLength: 300,
              decoration: const InputDecoration(counterText: ''),
            ),
            const SizedBox(height: 24),
            DesignButton(
              _busy ? 'Preparing Card…' : 'Share Greeting Card',
              icon: StitchIcons.share,
              iconFirst: true,
              onPressed: _busy ? null : _share,
            ),
          ],
        ),
      ),
    );
  }
}

class _FestivalBannerSlider extends StatefulWidget {
  const _FestivalBannerSlider({required this.images});
  final List<String> images;

  @override
  State<_FestivalBannerSlider> createState() => _FestivalBannerSliderState();
}

class _FestivalBannerSliderState extends State<_FestivalBannerSlider> {
  final PageController _controller = PageController();
  Timer? _timer;
  int _index = 0;

  @override
  void initState() {
    super.initState();
    if (widget.images.length > 1) {
      _timer = Timer.periodic(const Duration(seconds: 4), (_) {
        if (!mounted || !_controller.hasClients) return;
        final next = (_index + 1) % widget.images.length;
        _controller.animateToPage(
          next,
          duration: const Duration(milliseconds: 400),
          curve: Curves.easeInOut,
        );
      });
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(16),
      child: SizedBox(
        height: 140,
        width: double.infinity,
        child: Stack(
          children: [
            PageView.builder(
              controller: _controller,
              itemCount: widget.images.length,
              onPageChanged: (i) => setState(() => _index = i),
              itemBuilder: (_, i) => CachedNetworkImage(
                imageUrl: widget.images[i],
                fit: BoxFit.cover,
                errorWidget: (_, _, _) =>
                    const ColoredBox(color: AppColors.brownDeep),
              ),
            ),
            if (widget.images.length > 1)
              Positioned(
                bottom: 8,
                left: 0,
                right: 0,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: List.generate(
                    widget.images.length,
                    (i) => Container(
                      width: i == _index ? 16 : 6,
                      height: 6,
                      margin: const EdgeInsets.symmetric(horizontal: 3),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(
                          alpha: i == _index ? 0.95 : 0.45,
                        ),
                        borderRadius: BorderRadius.circular(3),
                      ),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
