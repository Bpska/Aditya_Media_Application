import '../../core/theme/stitch_icons.dart';

import 'dart:async';
import 'dart:io';

import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:path_provider/path_provider.dart';
import 'package:screenshot/screenshot.dart';
import 'package:share_plus/share_plus.dart';

import 'package:cached_network_image/cached_network_image.dart';
import '../../core/config/app_language.dart';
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
  int _themeIndex = 0;
  bool _busy = false;
  List<GreetingTemplate>? _published;
  bool _messageEdited = false;
  bool _hasSelection = false;

  static const _cardThemes = [
    (
      'Sapphire',
      [Color(0xFF001F54), Color(0xFF00449E), Color(0xFF0077B6)],
      Color(0xFFFBBF24),
    ),
    (
      'Saffron',
      [Color(0xFF5C1009), Color(0xFFA81C1C), Color(0xFFD97706)],
      Color(0xFFFDE047),
    ),
    (
      'Emerald',
      [Color(0xFF053B2C), Color(0xFF047857), Color(0xFF0D9488)],
      Color(0xFFFCD34D),
    ),
    (
      'Royal',
      [Color(0xFF2E0854), Color(0xFF5B21B6), Color(0xFF7E22CE)],
      Color(0xFFFDE68A),
    ),
  ];

  static const _quickWishes = [
    'Wishing you joy, prosperity, and divine blessings!',
    'May Lord Jagannath bless you and your family with peace & happiness!',
    'ଜୟ ଜଗନ୍ନାଥ! ଆପଣ ଓ ଆପଣଙ୍କ ପରିବାରକୁ ହାର୍ଦ୍ଦିକ ଶୁଭେଚ୍ଛା ଓ ଅଭିନନ୍ଦନ।',
    'May every day ahead shine with good health, success, and togetherness!',
  ];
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
    _themeIndex = 0;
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
            Builder(
              builder: (context) {
                final palette = _cardThemes[_themeIndex];
                final goldAccent = palette.$3;
                final bgUrl = Env.mediaUrl(
                  _published?.elementAtOrNull(_occasion)?.imageUrl,
                );
                final occasionLabels =
                    _published?.map((tpl) => tpl.label).toList() ?? _occasions;
                final safeIdx = _occasion.clamp(0, occasionLabels.length - 1);
                final activeOccasion = occasionLabels[safeIdx];
                final senderName = _name.text.trim().isEmpty
                    ? 'Aditya Media'
                    : _name.text.trim();

                return Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Elevated Festive Greeting Card Preview
                    DecoratedBox(
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(24),
                        boxShadow: [
                          BoxShadow(
                            color: palette.$2[1].withValues(alpha: 0.28),
                            blurRadius: 24,
                            offset: const Offset(0, 12),
                          ),
                        ],
                      ),
                      child: Screenshot(
                        controller: _capture,
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(24),
                          child: Stack(
                            children: [
                              // Rich Festive Gradient or Uploaded Poster Background
                              Positioned.fill(
                                child: bgUrl != null
                                    ? CachedNetworkImage(
                                        imageUrl: bgUrl,
                                        fit: BoxFit.cover,
                                        errorWidget: (_, _, _) => DecoratedBox(
                                          decoration: BoxDecoration(
                                            gradient: LinearGradient(
                                              colors: palette.$2,
                                              begin: Alignment.topLeft,
                                              end: Alignment.bottomRight,
                                            ),
                                          ),
                                        ),
                                      )
                                    : DecoratedBox(
                                        decoration: BoxDecoration(
                                          gradient: LinearGradient(
                                            colors: palette.$2,
                                            begin: Alignment.topLeft,
                                            end: Alignment.bottomRight,
                                          ),
                                        ),
                                      ),
                              ),
                              // Ambient Glowing Festive Orbs (when gradient theme active)
                              if (bgUrl == null) ...[
                                Positioned(
                                  top: -36,
                                  right: -28,
                                  child: Container(
                                    width: 140,
                                    height: 140,
                                    decoration: BoxDecoration(
                                      shape: BoxShape.circle,
                                      color: goldAccent.withValues(alpha: 0.14),
                                    ),
                                  ),
                                ),
                                Positioned(
                                  bottom: -44,
                                  left: -30,
                                  child: Container(
                                    width: 160,
                                    height: 160,
                                    decoration: BoxDecoration(
                                      shape: BoxShape.circle,
                                      color: Colors.white.withValues(
                                        alpha: 0.08,
                                      ),
                                    ),
                                  ),
                                ),
                              ],
                              // Dark readability scrim when custom image is used
                              if (bgUrl != null)
                                Positioned.fill(
                                  child: ColoredBox(
                                    color: Colors.black.withValues(alpha: 0.48),
                                  ),
                                ),
                              // Ornate Inner Golden Frame + Card Content
                              Container(
                                margin: const EdgeInsets.all(10),
                                constraints: const BoxConstraints(
                                  minHeight: 256,
                                ),
                                width: double.infinity,
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 22,
                                  vertical: 24,
                                ),
                                decoration: BoxDecoration(
                                  borderRadius: BorderRadius.circular(16),
                                  border: Border.all(
                                    color: goldAccent.withValues(alpha: 0.55),
                                    width: 1.3,
                                  ),
                                ),
                                child: Column(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  crossAxisAlignment: CrossAxisAlignment.center,
                                  children: [
                                    // Glowing Brand Emblem
                                    Container(
                                      width: 58,
                                      height: 58,
                                      padding: const EdgeInsets.all(2.5),
                                      decoration: BoxDecoration(
                                        shape: BoxShape.circle,
                                        border: Border.all(
                                          color: goldAccent,
                                          width: 2,
                                        ),
                                        boxShadow: [
                                          BoxShadow(
                                            color: goldAccent.withValues(
                                              alpha: 0.35,
                                            ),
                                            blurRadius: 12,
                                          ),
                                        ],
                                      ),
                                      child: const DesignImage(
                                        'greeting_card_studio',
                                        0,
                                        radius: 99,
                                      ),
                                    ),
                                    const SizedBox(height: 14),
                                    // Festive Ribbon Occasion Badge
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 14,
                                        vertical: 5,
                                      ),
                                      decoration: BoxDecoration(
                                        color: Colors.black.withValues(
                                          alpha: 0.24,
                                        ),
                                        borderRadius: BorderRadius.circular(99),
                                        border: Border.all(
                                          color: goldAccent.withValues(
                                            alpha: 0.6,
                                          ),
                                        ),
                                      ),
                                      child: Text(
                                        activeOccasion.toUpperCase(),
                                        textAlign: TextAlign.center,
                                        style: t.labelSmall?.copyWith(
                                          color: goldAccent,
                                          fontWeight: FontWeight.w800,
                                          letterSpacing: 1.2,
                                        ),
                                      ),
                                    ),
                                    const SizedBox(height: 14),
                                    // Main Greeting Message
                                    Text(
                                      _message.text.trim().isEmpty
                                          ? 'Wishing you joy, prosperity, and divine blessings!'
                                          : _renderedMessage,
                                      textAlign: TextAlign.center,
                                      style: t.headlineSmall?.copyWith(
                                        color: Colors.white,
                                        fontWeight: FontWeight.w700,
                                        height: 1.32,
                                        shadows: const [
                                          Shadow(
                                            color: Colors.black38,
                                            blurRadius: 8,
                                            offset: Offset(0, 2),
                                          ),
                                        ],
                                      ),
                                    ),
                                    const SizedBox(height: 16),
                                    // Decorative Golden Divider
                                    Row(
                                      mainAxisAlignment:
                                          MainAxisAlignment.center,
                                      children: [
                                        Container(
                                          width: 36,
                                          height: 1,
                                          color: goldAccent.withValues(
                                            alpha: 0.5,
                                          ),
                                        ),
                                        Padding(
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 8,
                                          ),
                                          child: Icon(
                                            Icons.diamond_outlined,
                                            size: 12,
                                            color: goldAccent,
                                          ),
                                        ),
                                        Container(
                                          width: 36,
                                          height: 1,
                                          color: goldAccent.withValues(
                                            alpha: 0.5,
                                          ),
                                        ),
                                      ],
                                    ),
                                    const SizedBox(height: 12),
                                    // Sender Pill
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 14,
                                        vertical: 6,
                                      ),
                                      decoration: BoxDecoration(
                                        color: Colors.white.withValues(
                                          alpha: 0.14,
                                        ),
                                        borderRadius: BorderRadius.circular(99),
                                      ),
                                      child: Text(
                                        'Warm wishes from $senderName',
                                        textAlign: TextAlign.center,
                                        style: t.labelMedium?.copyWith(
                                          color: Colors.white,
                                          fontWeight: FontWeight.w600,
                                        ),
                                      ),
                                    ),
                                    const SizedBox(height: 8),
                                    Text(
                                      'adityamedia.in',
                                      style: t.labelSmall?.copyWith(
                                        color: Colors.white.withValues(
                                          alpha: 0.55,
                                        ),
                                        fontSize: 10,
                                        letterSpacing: 0.6,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),

                    const SizedBox(height: 22),

                    // Card Color Theme Swatches
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          AppLanguage.text(context, 'CARD THEME'),
                          style: t.labelSmall?.copyWith(
                            color: AppColors.muted,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.8,
                          ),
                        ),
                        Row(
                          children: [
                            for (int i = 0; i < _cardThemes.length; i++)
                              Padding(
                                padding: const EdgeInsets.only(left: 8),
                                child: InkWell(
                                  borderRadius: BorderRadius.circular(99),
                                  onTap: () =>
                                      setState(() => _themeIndex = i),
                                  child: AnimatedContainer(
                                    duration: const Duration(milliseconds: 180),
                                    width: 30,
                                    height: 30,
                                    decoration: BoxDecoration(
                                      shape: BoxShape.circle,
                                      gradient: LinearGradient(
                                        colors: _cardThemes[i].$2,
                                        begin: Alignment.topLeft,
                                        end: Alignment.bottomRight,
                                      ),
                                      border: Border.all(
                                        color: _themeIndex == i
                                            ? AppColors.amber
                                            : Colors.white,
                                        width: _themeIndex == i ? 2.5 : 1.5,
                                      ),
                                      boxShadow: const [
                                        BoxShadow(
                                          color: Colors.black12,
                                          blurRadius: 4,
                                        ),
                                      ],
                                    ),
                                    child: _themeIndex == i
                                        ? const Icon(
                                            Icons.check_rounded,
                                            size: 16,
                                            color: Colors.white,
                                          )
                                        : null,
                                  ),
                                ),
                              ),
                          ],
                        ),
                      ],
                    ),

                    const SizedBox(height: 18),

                    // Occasion Horizontal Pills
                    Text(
                      AppLanguage.text(context, 'CHOOSE OCCASION'),
                      style: t.labelSmall?.copyWith(
                        color: AppColors.muted,
                        fontWeight: FontWeight.w700,
                        letterSpacing: 0.8,
                      ),
                    ),
                    const SizedBox(height: 8),
                    SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      child: Row(
                        children: [
                          for (int i = 0; i < occasionLabels.length; i++)
                            Padding(
                              padding: const EdgeInsets.only(right: 8),
                              child: ChoiceChip(
                                label: Text(occasionLabels[i]),
                                selected: safeIdx == i,
                                onSelected: (_) => setState(() {
                                  _occasion = i;
                                  _hasSelection = true;
                                  _messageEdited = false;
                                  _message.text = _defaultMessage;
                                }),
                              ),
                            ),
                        ],
                      ),
                    ),

                    const SizedBox(height: 18),

                    // Personalize Form Card
                    DesignCard(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            AppLanguage.text(context, 'Your Name'),
                            style: t.labelMedium?.copyWith(
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          const SizedBox(height: 6),
                          TextField(
                            controller: _name,
                            style: t.bodyMedium,
                            onChanged: (_) => setState(() {}),
                            maxLength: 80,
                            decoration: InputDecoration(
                              hintText: AppLanguage.text(context, 'Your name'),
                              prefixIcon: const Icon(
                                Icons.person_outline_rounded,
                                size: 20,
                              ),
                              counterText: '',
                            ),
                          ),
                          const SizedBox(height: 14),
                          Text(
                            AppLanguage.text(context, 'Quick Wishes'),
                            style: t.labelSmall?.copyWith(
                              color: AppColors.muted,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          const SizedBox(height: 8),
                          SingleChildScrollView(
                            scrollDirection: Axis.horizontal,
                            child: Row(
                              children: [
                                for (int i = 0; i < _quickWishes.length; i++)
                                  Padding(
                                    padding: const EdgeInsets.only(right: 8),
                                    child: ActionChip(
                                      avatar: const Icon(
                                        Icons.format_quote_rounded,
                                        size: 15,
                                      ),
                                      label: Text(
                                        _quickWishes[i].length > 30
                                            ? '${_quickWishes[i].substring(0, 30)}…'
                                            : _quickWishes[i],
                                        style: t.labelSmall,
                                      ),
                                      onPressed: () => setState(() {
                                        _messageEdited = true;
                                        _message.text = _quickWishes[i];
                                      }),
                                    ),
                                  ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 12),
                          Text(
                            AppLanguage.text(context, 'Greeting Message'),
                            style: t.labelMedium?.copyWith(
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          const SizedBox(height: 6),
                          TextField(
                            controller: _message,
                            style: t.bodyMedium,
                            onChanged: (_) =>
                                setState(() => _messageEdited = true),
                            minLines: 3,
                            maxLines: 5,
                            maxLength: 300,
                            decoration: const InputDecoration(counterText: ''),
                          ),
                        ],
                      ),
                    ),

                    const SizedBox(height: 20),
                    DesignButton(
                      _busy
                          ? 'Preparing Card…'
                          : AppLanguage.text(context, 'Share Greeting Card'),
                      icon: StitchIcons.share,
                      iconFirst: true,
                      onPressed: _busy ? null : _share,
                    ),
                  ],
                );
              },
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
