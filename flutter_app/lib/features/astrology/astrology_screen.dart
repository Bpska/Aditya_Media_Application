import '../../core/theme/stitch_icons.dart';

import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:share_plus/share_plus.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../widgets/design_widgets.dart';
import '../../core/config/app_language.dart';
import '../../core/theme/app_colors.dart';
import '../../core/config/rasi_catalog.dart';
import '../../providers/feed_provider.dart';
import '../../providers/auth_controller.dart';
import '../../providers/app_providers.dart';
import '../../data/models/rasi_model.dart';

class AstrologyScreen extends ConsumerStatefulWidget {
  const AstrologyScreen({super.key});
  @override
  ConsumerState<AstrologyScreen> createState() => _AstrologyScreenState();
}

class _AstrologyScreenState extends ConsumerState<AstrologyScreen> {
  String? _selected;
  bool _saving = false;
  static const _names = [
    'Mesha',
    'Brusha',
    'Mithuna',
    'Karkata',
    'Simha',
    'Kanya',
    'Tula',
    'Bicha',
    'Dhanu',
    'Makara',
    'Kumbha',
    'Mina',
  ];
  static const _icons = [
    StitchIcons.local_fire_department,
    StitchIcons.eco,
    StitchIcons.air,
    StitchIcons.water_drop,
    StitchIcons.wb_sunny,
    StitchIcons.spa,
    StitchIcons.balance,
    StitchIcons.nights_stay,
    StitchIcons.explore,
    StitchIcons.landscape,
    StitchIcons.waves,
    StitchIcons.auto_awesome,
  ];
  Future<void> _save(String key) async {
    if (ref.read(authControllerProvider).isGuest) return;
    setState(() => _saving = true);
    try {
      final user = await ref.read(userRepositoryProvider).updateMyRasi(key);
      ref.read(authControllerProvider.notifier).setAuthenticated(user);
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final panchang = ref.watch(panchangTodayProvider);
    final predictions = ref.watch(rasiTodayProvider);
    final lang = ref.watch(languageProvider);
    final key =
        _selected ?? ref.watch(authControllerProvider).user?.myRasi ?? 'Simha';
    final entry = RasiCatalog.byKey(key);
    final index = RasiCatalog.all.indexOf(entry);
    final todayInIndia = DateTime.now().toUtc().add(
      const Duration(hours: 5, minutes: 30),
    );
    final matches =
        predictions.asData?.value
            .where((r) => RasiCatalog.find(r.rasi) == entry)
            .toList() ??
        <RasiModel>[];
    final r = matches.isEmpty ? null : matches.first;
    final t = Theme.of(context).textTheme;
    final outlook = <String, String>{};
    for (final line
        in r?.prediction.split(
              RegExp(r'\n|(?=Career:|Finance:|Love:|Health:)'),
            ) ??
            <String>[]) {
      final match = RegExp(
        r'^(Career|Finance|Love|Health):\s*(.+)$',
        caseSensitive: false,
      ).firstMatch(line.trim());
      if (match != null) {
        outlook[match[1]!.toLowerCase()] = match[2]!;
      }
    }
    return Scaffold(
      appBar: DesignHeader(
        'Daily Horoscope',
        subtitle:
            '${DateFormat('MMM dd, yyyy').format(todayInIndia)} · Panchang',
        back: false,
        actions: [
          FilledButton.icon(
            style: FilledButton.styleFrom(
              backgroundColor: AppColors.success,
              foregroundColor: AppColors.ink,
              minimumSize: const Size(0, 30),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
              textStyle: t.labelSmall,
              shape: const StadiumBorder(),
            ),
            onPressed: r == null
                ? null
                : () => SharePlus.instance.share(
                    ShareParams(
                      text:
                          '${entry.key} (${entry.english})\n${r.prediction}\nAditya Media',
                    ),
                  ),
            icon: const Icon(StitchIcons.share_outlined, size: 18),
            label: Text(AppLanguage.text(context, 'Share')),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(rasiTodayProvider);
          ref.invalidate(panchangTodayProvider);
          try {
            await Future.wait([
              ref.read(rasiTodayProvider.future),
              ref.read(panchangTodayProvider.future),
            ]);
          } catch (_) {
            /* Screen shows the error. */
          }
        },
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 108),
          children: [
            DesignCard(
              color: AppColors.brown,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        width: 48,
                        height: 48,
                        decoration: const BoxDecoration(
                          shape: BoxShape.circle,
                          color: AppColors.amber,
                        ),
                        child: Icon(
                          _icons[index],
                          color: AppColors.ink,
                          size: 26,
                          fill: 1,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              AppLanguage.text(context, 'YOUR SIGN'),
                              style: t.labelSmall?.copyWith(
                                color: AppColors.amber,
                              ),
                            ),
                            Text(
                              lang == 'od'
                                  ? '${entry.odia} (${_names[index]})'
                                  : '${_names[index]} (${entry.english})',
                              style: t.headlineSmall?.copyWith(
                                color: Colors.white,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: AppColors.brownDeep,
                          borderRadius: BorderRadius.circular(99),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(
                              StitchIcons.star,
                              size: 16,
                              fill: 1,
                              color: AppColors.amber,
                            ),
                            const SizedBox(width: 4),
                            Text(
                              r?.rating?.toStringAsFixed(1) ?? 'Daily',
                              style: t.labelSmall?.copyWith(
                                color: Colors.white,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  if (r != null && [r.luckyNumber, r.luckyColor, r.luckyStar].any((value) => value != null && value.isNotEmpty))
                  Container(
                    padding: const EdgeInsets.symmetric(vertical: 8),
                    decoration: BoxDecoration(
                      color: AppColors.brownDeep.withValues(alpha: .7),
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Row(
                      children: [
                        for (int i = 0; i < 3; i++)
                          Expanded(
                            child: Container(
                              decoration: BoxDecoration(
                                border: i > 0
                                    ? const Border(
                                        left: BorderSide(
                                          color: AppColors.brownDeep,
                                        ),
                                      )
                                    : null,
                              ),
                              child: Column(
                                children: [
                                  Text(
                                    ['Lucky No.', 'Color', 'Nakshatra'][i],
                                    style: t.bodySmall?.copyWith(
                                      color: Colors.white.withValues(
                                        alpha: .75,
                                      ),
                                    ),
                                  ),
                                  Text(
                                    [
                                      r.luckyNumber ?? '—',
                                      r.luckyColor ?? '—',
                                      r.luckyStar ?? '—',
                                    ][i],
                                    style: t.titleMedium?.copyWith(
                                      color: AppColors.amber,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  if (r != null) ...[
                    Text('${r.source ?? 'Aditya editorial'} · ${r.providerDate ?? DateFormat('yyyy-MM-dd').format(todayInIndia)}',
                      style: t.labelSmall?.copyWith(color: AppColors.amber)),
                    if (r.language != null && r.language != ref.watch(languageProvider))
                      Text('Reading available in ${r.language == 'en' ? 'English' : r.language == 'od' ? 'Odia' : 'Hindi'}',
                        style: t.bodySmall?.copyWith(color: Colors.white70)),
                    const SizedBox(height: 8),
                  ],
                  if (predictions.isLoading)
                    const LinearProgressIndicator(color: AppColors.amber)
                  else if (outlook.isNotEmpty)
                    LayoutBuilder(
                      builder: (c, constraints) => Wrap(
                        spacing: 12,
                        runSpacing: 12,
                        children: [
                          for (final label in [
                            'Career',
                            'Finance',
                            'Love',
                            'Health',
                          ])
                            SizedBox(
                              width: (constraints.maxWidth - 12) / 2,
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    label,
                                    style: t.labelSmall?.copyWith(
                                      color: AppColors.amber,
                                    ),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    outlook[label.toLowerCase()] ?? '—',
                                    style: t.bodySmall?.copyWith(
                                      color: Colors.white.withValues(alpha: .9),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                        ],
                      ),
                    )
                  else
                    Text(
                      r?.prediction ??
                          (predictions.hasError
                              ? 'Connect to load today’s horoscope.'
                              : 'Today’s prediction has not been published yet.'),
                      style: t.bodySmall?.copyWith(
                        color: Colors.white.withValues(alpha: .9),
                      ),
                    ),
                ],
              ),
            ),
            if (r?.sourceUrl != null)
              TextButton(onPressed: () => launchUrl(Uri.parse(r!.sourceUrl!), mode: LaunchMode.externalApplication),
                child: const Text('Powered by FreeHoroscopeAPI')),
            if (predictions.hasError || (!predictions.isLoading && r == null))
              TextButton(onPressed: () => ref.invalidate(rasiTodayProvider), child: const Text('Retry horoscope')),
            if (panchang.hasError)
              TextButton(onPressed: () => ref.invalidate(panchangTodayProvider), child: const Text('Retry Panchang')),
            if (panchang.value case final calendar?)
              if ([
                calendar.tithi,
                calendar.nakshatra,
                calendar.sunrise,
                calendar.sunset,
                calendar.festival,
              ].any((value) => value != null)) ...[
                const SizedBox(height: 12),
                DesignCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Panchang', style: t.titleMedium),
                      if (calendar.location != null) Text(calendar.location!, style: t.bodySmall),
                      if (calendar.yoga != null) Text('Yoga: ${calendar.yoga}'),
                      if (calendar.karana != null) Text('Karana: ${calendar.karana}'),
                      if (calendar.sourceUrl != null) TextButton(
                        onPressed: () => launchUrl(Uri.parse(calendar.sourceUrl!), mode: LaunchMode.externalApplication),
                        child: const Text('Powered by FreeHoroscopeAPI')),
                      if (calendar.festival case final festival?)
                        Text(festival),
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 12,
                        runSpacing: 6,
                        children: [
                          if (calendar.tithi case final value?)
                            Text('Tithi: $value'),
                          if (calendar.nakshatra case final value?)
                            Text('Nakshatra: $value'),
                          if (calendar.sunrise case final value?)
                            Text('Sunrise: $value'),
                          if (calendar.sunset case final value?)
                            Text('Sunset: $value'),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            const SizedBox(height: 24),
            SectionHeading(AppLanguage.text(context, 'All 12 Signs')),
            const SizedBox(height: 12),
            DesignCard(
              border: true,
              padding: EdgeInsets.zero,
              child: Column(
                children: [
                  for (int row = 0; row < 4; row++)
                    SizedBox(
                      height:
                          (row < 3 ? 91 : 90) +
                          (MediaQuery.textScalerOf(context)
                                      .scale(1)
                                      .clamp(1, 1.5) -
                                  1) *
                              110,
                      child: Row(
                        children: [
                          for (int col = 0; col < 3; col++)
                            Expanded(
                              child: Builder(
                                builder: (c) {
                                  final i = row * 3 + col;
                                  final selected = RasiCatalog.all[i] == entry;
                                  return InkWell(
                                    onTap: () => setState(
                                      () => _selected = RasiCatalog.all[i].key,
                                    ),
                                    child: AnimatedContainer(
                                      duration: const Duration(
                                        milliseconds: 180,
                                      ),
                                      decoration: BoxDecoration(
                                        color: selected
                                            ? Theme.of(context)
                                                  .colorScheme
                                                  .surfaceContainerHighest
                                            : null,
                                        border: Border(
                                          right: col < 2
                                              ? const BorderSide(
                                                  color: AppColors.outline,
                                                )
                                              : BorderSide.none,
                                          bottom: row < 3
                                              ? const BorderSide(
                                                  color: AppColors.outline,
                                                )
                                              : BorderSide.none,
                                        ),
                                      ),
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 4,
                                        vertical: 12,
                                      ),
                                      child: Column(
                                        mainAxisAlignment:
                                            MainAxisAlignment.center,
                                        children: [
                                          Icon(
                                            _icons[i],
                                            size: 22,
                                            color: selected
                                                ? Theme.of(context).colorScheme.primary
                                                : Theme.of(context).colorScheme.onSurfaceVariant,
                                          ),
                                          const SizedBox(height: 4),
                                          Text(
                                            _names[i],
                                            style: t.titleMedium,
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                          ),
                                          const SizedBox(height: 4),
                                          Text(
                                            RasiCatalog.all[i].english,
                                            style: t.bodySmall,
                                            textAlign: TextAlign.center,
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                          ),
                                        ],
                                      ),
                                    ),
                                  );
                                },
                              ),
                            ),
                        ],
                      ),
                    ),
                ],
              ),
            ),
            if (_selected != null &&
                !ref.watch(authControllerProvider).isGuest) ...[
              const SizedBox(height: 16),
              DesignButton(
                _saving ? 'Saving…' : 'Set as My Rasi',
                onPressed: _saving ? null : () => _save(key),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
