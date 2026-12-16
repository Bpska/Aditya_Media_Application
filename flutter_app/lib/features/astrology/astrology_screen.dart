import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/config/app_language.dart';
import '../../core/config/env.dart';
import '../../core/config/rasi_catalog.dart';
import '../../core/theme/app_colors.dart';
import '../../data/models/rasi_model.dart';
import '../../providers/app_providers.dart';
import '../../providers/auth_controller.dart';
import '../../providers/feed_provider.dart';
import '../../widgets/design_widgets.dart';
import '../../widgets/liquid_glass.dart';
import '../../widgets/share_text.dart';

class AstrologyScreen extends ConsumerStatefulWidget {
  const AstrologyScreen({super.key});

  @override
  ConsumerState<AstrologyScreen> createState() => _AstrologyScreenState();
}

class _AstrologyScreenState extends ConsumerState<AstrologyScreen> {
  String? _selected;
  bool _saving = false;

  Future<void> _save(RasiEntry entry) async {
    if (ref.read(authControllerProvider).isGuest) {
      context.push('/login');
      return;
    }
    setState(() => _saving = true);
    try {
      final user = await ref
          .read(userRepositoryProvider)
          .updateMyRasi(entry.key);
      if (!user.notificationsEnabled) {
        await ref
            .read(authControllerProvider.notifier)
            .updatePreferences(notificationsEnabled: true);
      } else if (mounted) {
        ref.read(authControllerProvider.notifier).setAuthenticated(user);
      }
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            '${entry.english} saved as your Rasi. Daily notifications enabled!',
          ),
        ),
      );
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text('$e')));
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  Widget _signImage(RasiEntry entry, double size) => ClipOval(
    child: Image.asset(
      'assets/rasi/rasi_${RasiCatalog.all.indexOf(entry)}.png',
      width: size,
      height: size,
      fit: BoxFit.cover,
      cacheWidth: (size * 3).round(),
      errorBuilder: (_, _, _) => SizedBox.square(
        dimension: size,
        child: Icon(entry.icon, color: AppColors.amber),
      ),
    ),
  );

  @override
  Widget build(BuildContext context) {
    final predictions = ref.watch(rasiTodayProvider);
    final panchang = ref.watch(panchangTodayProvider);
    final lang = ref.watch(languageProvider);
    final savedKey = ref.watch(authControllerProvider).user?.myRasi;
    final entry = RasiCatalog.byKey(_selected ?? savedKey ?? 'Simha');
    final RasiModel? reading = predictions.value
        ?.where(
          (r) =>
              RasiCatalog.find(r.rasi) == entry &&
              r.prediction.trim().isNotEmpty,
        )
        .firstOrNull;
    final now = DateTime.now().toUtc().add(
      const Duration(hours: 5, minutes: 30),
    );
    final readingDate = DateTime.tryParse(reading?.providerDate ?? '') ?? now;
    final date = DateFormat('EEEE, d MMMM yyyy').format(readingDate);
    final t = Theme.of(context).textTheme;
    final scheme = Theme.of(context).colorScheme;
    final calendar = panchang.value;
    final signName = lang == 'od' ? entry.odia : entry.key;
    final luckyDetails = <(String, String?)>[
      ('Lucky number', reading?.luckyNumber),
      ('Lucky color', reading?.luckyColor),
      ('Lucky Nakshatra', reading?.luckyStar),
      ('Rating', reading?.rating?.toStringAsFixed(1)),
    ].where((item) => item.$2?.trim().isNotEmpty == true).toList();
    final calendarDetails = <(String, String?)>[
      ('Location', calendar?.location),
      ('Tithi', calendar?.tithi),
      ('Nakshatra', calendar?.nakshatra),
      ('Yoga', calendar?.yoga),
      ('Karana', calendar?.karana),
      ('Sunrise', calendar?.sunrise),
      ('Sunset', calendar?.sunset),
      ('Festival', calendar?.festival),
    ].where((item) => item.$2?.trim().isNotEmpty == true).toList();
    final message = reading == null
        ? null
        : [
            'Aditya Media · Daily Rasi Phal',
            '${entry.odia} · ${entry.key} (${entry.english})',
            date,
            '',
            reading.prediction.trim(),
            if (luckyDetails.isNotEmpty) '',
            for (final (label, value) in luckyDetails) '$label: $value',
            if (calendarDetails.isNotEmpty) ...[
              '',
              'Panchang for ${DateFormat('d MMMM yyyy').format(now)}',
              for (final (label, value) in calendarDetails) '$label: $value',
            ],
            '',
            'Get the Aditya Media app',
            Env.appDownloadUrl,
          ].join('\n');

    return Scaffold(
      appBar: const DesignHeader('Daily Horoscope', back: false),
      body: RefreshIndicator(
        onRefresh: () async {
          try {
            await Future.wait([
              ref.refresh(rasiTodayProvider.future),
              ref.refresh(panchangTodayProvider.future),
            ]);
          } catch (_) {
            // Each section exposes its own retry.
          }
        },
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 32),
          children: [
            DecoratedBox(
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(28),
                gradient: const LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [
                    Color(0xFF173765),
                    Color(0xFF40345E),
                    Color(0xFF101D3A),
                  ],
                ),
              ),
              child: LiquidGlass(
                dark: true,
                blur: false,
                tintOpacity: .28,
                borderRadius: BorderRadius.circular(28),
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                date,
                                style: t.labelMedium?.copyWith(
                                  color: Colors.white70,
                                ),
                              ),
                              const SizedBox(height: 8),
                              Text(
                                signName,
                                style: t.headlineMedium?.copyWith(
                                  color: Colors.white,
                                ),
                              ),
                              Text(
                                entry.english,
                                style: t.titleMedium?.copyWith(
                                  color: AppColors.amber,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 12),
                        _signImage(entry, 76),
                      ],
                    ),
                    if (luckyDetails.isNotEmpty) ...[
                      const SizedBox(height: 18),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: [
                          for (final (label, value) in luckyDetails)
                            DecoratedBox(
                              decoration: BoxDecoration(
                                color: Colors.white.withValues(alpha: .12),
                                borderRadius: BorderRadius.circular(14),
                              ),
                              child: Padding(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 10,
                                  vertical: 7,
                                ),
                                child: Text(
                                  '$label · $value',
                                  style: t.labelMedium?.copyWith(
                                    color: Colors.white,
                                  ),
                                ),
                              ),
                            ),
                        ],
                      ),
                    ],
                  ],
                ),
              ),
            ),
            const SizedBox(height: 14),
            SectionHeading(AppLanguage.text(context, 'All 12 Signs')),
            const SizedBox(height: 8),
            GridView.builder(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 3,
                crossAxisSpacing: 10,
                mainAxisSpacing: 10,
                childAspectRatio: 0.95,
              ),
              itemCount: RasiCatalog.all.length,
              itemBuilder: (context, i) {
                final sign = RasiCatalog.all[i];
                final selected = entry == sign;
                return Semantics(
                  selected: selected,
                  button: true,
                  child: DesignCard(
                    color: selected
                        ? scheme.primary.withValues(alpha: .14)
                        : null,
                    border: selected,
                    onTap: () => setState(() => _selected = sign.key),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 6,
                      vertical: 8,
                    ),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        _signImage(sign, 42),
                        const SizedBox(height: 6),
                        Text(
                          lang == 'od' ? sign.odia : sign.english,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: t.labelMedium?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        if (lang != 'od')
                          Text(
                            sign.odia,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: t.labelSmall?.copyWith(
                              color: AppColors.muted,
                              fontSize: 10,
                            ),
                          ),
                      ],
                    ),
                  ),
                );
              },
            ),
            const SizedBox(height: 16),
            DesignCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Daily forecast', style: t.titleLarge),
                  const SizedBox(height: 8),
                  if (reading != null) ...[
                    SelectableText(
                      reading.prediction,
                      style: t.bodyMedium?.copyWith(height: 1.6),
                    ),
                    if (reading.language != null && reading.language != lang)
                      Text(
                        'Reading language · ${reading.language!.toUpperCase()}',
                        style: t.bodySmall,
                      ),
                    const SizedBox(height: 12),
                    Builder(
                      builder: (context) => FilledButton.icon(
                        onPressed: () => shareText(
                          context,
                          message!,
                          title: '${entry.english} Rasi Phal',
                        ),
                        icon: const Icon(Icons.ios_share_rounded),
                        label: Text(AppLanguage.text(context, 'Share')),
                      ),
                    ),
                  ] else if (predictions.isLoading)
                    const LinearProgressIndicator()
                  else ...[
                    Text(
                      predictions.hasError ? 'Could not load the horoscope.' : 'Today’s forecast has not been published for this sign.',
                    ),
                    TextButton(
                      onPressed: () => ref.invalidate(rasiTodayProvider),
                      child: const Text('Retry horoscope'),
                    ),
                  ],
                  if (_selected != null &&
                      RasiCatalog.find(savedKey ?? '') != entry)
                    TextButton(
                      onPressed: _saving ? null : () => _save(entry),
                      child: Text(_saving ? 'Saving…' : 'Set as My Rasi'),
                    ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            DesignCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Panchang', style: t.titleLarge),
                  const SizedBox(height: 8),
                  if (panchang.isLoading) const LinearProgressIndicator(),
                  if (calendarDetails.isEmpty && !panchang.isLoading)
                    Text(
                      panchang.hasError
                          ? 'Could not load Panchang.'
                          : 'Panchang is unavailable today.',
                    ),
                  for (final (label, value) in calendarDetails)
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 4),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.center,
                        children: [
                          if (label == 'Sunrise') ...[
                            const _CelestialIcon(isSun: true),
                            const SizedBox(width: 8),
                          ] else if (label == 'Sunset') ...[
                            const _CelestialIcon(isSun: false),
                            const SizedBox(width: 8),
                          ],
                          Expanded(
                            child: Text(
                              AppLanguage.text(context, label),
                              style: t.labelLarge,
                            ),
                          ),
                          Expanded(
                            child: Text(value!, textAlign: TextAlign.end),
                          ),
                        ],
                      ),
                    ),
                  if (calendarDetails.isEmpty && !panchang.isLoading)
                    TextButton(
                      onPressed: () => ref.invalidate(panchangTodayProvider),
                      child: const Text('Retry Panchang'),
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _CelestialIcon extends StatefulWidget {
  const _CelestialIcon({required this.isSun});
  final bool isSun;

  @override
  State<_CelestialIcon> createState() => _CelestialIconState();
}

class _CelestialIconState extends State<_CelestialIcon>
    with SingleTickerProviderStateMixin {
  late final AnimationController _ctrl = AnimationController(
    vsync: this,
    duration: Duration(milliseconds: widget.isSun ? 3600 : 3200),
  )..repeat(reverse: true);

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final reduced = MediaQuery.disableAnimationsOf(context);
    final icon = Icon(
      widget.isSun ? Icons.wb_sunny_rounded : Icons.nights_stay_rounded,
      size: 20,
      color: widget.isSun ? const Color(0xFFF59E0B) : const Color(0xFF6366F1),
    );
    if (reduced) return icon;
    return RepaintBoundary(
      child: AnimatedBuilder(
        animation: _ctrl,
        builder: (_, child) {
          final v = Curves.easeInOut.transform(_ctrl.value);
          if (widget.isSun) {
            return Transform.scale(
              scale: 0.94 + 0.14 * v,
              child: Transform.rotate(angle: v * 0.35, child: child),
            );
          }
          return Transform.translate(
            offset: Offset(0, -2.0 + 4.0 * v),
            child: child,
          );
        },
        child: icon,
      ),
    );
  }
}
