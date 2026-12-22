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

    final shortDate = DateFormat('MMM d, yyyy').format(readingDate);
    final isoDate = DateFormat('yyyy-MM-dd').format(readingDate);
    final locationText = calendar?.location?.trim().isNotEmpty == true
        ? calendar!.location!.trim()
        : AppLanguage.text(context, 'Bhubaneswar, Odisha');
    final isSavedRasi =
        savedKey != null && RasiCatalog.find(savedKey) == entry;

    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      backgroundColor: isDark ? null : const Color(0xFFF2F7FB),
      appBar: PreferredSize(
        preferredSize: const Size.fromHeight(74),
        child: Material(
          color: isDark ? AppColors.darkSkyNav : const Color(0xFFF2F7FB),
          child: SafeArea(
            bottom: false,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(14, 8, 14, 6),
              child: LiquidGlass(
                dark: isDark,
                blur: false,
                borderRadius: BorderRadius.circular(999),
                padding: const EdgeInsets.fromLTRB(18, 6, 8, 6),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Text(
                            AppLanguage.text(context, 'Daily Horoscope'),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: t.titleMedium?.copyWith(
                              fontWeight: FontWeight.w800,
                              fontSize: 18,
                              color: isDark ? Colors.white : AppColors.brown,
                            ),
                          ),
                          Text(
                            '$shortDate • ${AppLanguage.text(context, 'Panchang')}',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: t.bodySmall?.copyWith(
                              color: AppColors.muted,
                              fontSize: 11.5,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 8),
                    Builder(
                      builder: (btnCtx) => Material(
                        color: const Color(0xFF17A56E),
                        borderRadius: BorderRadius.circular(999),
                        elevation: 1,
                        shadowColor: const Color(
                          0xFF17A56E,
                        ).withValues(alpha: .35),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(999),
                          onTap: message == null
                              ? null
                              : () => shareText(
                                  btnCtx,
                                  message,
                                  title: '${entry.english} Rasi Phal',
                                ),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 15,
                              vertical: 10,
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(
                                  Icons.share_outlined,
                                  size: 17,
                                  color: Color(0xFF042F1E),
                                ),
                                const SizedBox(width: 6),
                                Text(
                                  AppLanguage.text(context, 'Share'),
                                  style: t.labelLarge?.copyWith(
                                    color: const Color(0xFF042F1E),
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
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
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 112),
          children: [
              Container(
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(24),
                  gradient: const LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [
                      Color(0xFF2B5AC2),
                      Color(0xFF1447A6),
                      Color(0xFF0A3285),
                    ],
                  ),
                  boxShadow: [
                    BoxShadow(
                      color: const Color(0xFF0A3285).withValues(alpha: .28),
                      blurRadius: 18,
                      offset: const Offset(0, 8),
                    ),
                  ],
                ),
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(2),
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            border: Border.all(
                              color: const Color(0xFF38BDF8),
                              width: 2,
                            ),
                          ),
                          child: _signImage(entry, 52),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                AppLanguage.text(context, 'YOUR SIGN'),
                                style: t.labelSmall?.copyWith(
                                  color: const Color(0xFF38BDF8),
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: 0.9,
                                  fontSize: 11,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                lang == 'od'
                                    ? '${entry.odia} (${entry.english})'
                                    : '${entry.key} (${entry.english})',
                                style: t.titleLarge?.copyWith(
                                  color: Colors.white,
                                  fontWeight: FontWeight.w800,
                                  fontSize: 19,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 6,
                          ),
                          decoration: BoxDecoration(
                            color: const Color(0xFF082259),
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(
                                Icons.star_rounded,
                                size: 15,
                                color: Color(0xFF38BDF8),
                              ),
                              const SizedBox(width: 5),
                              Text(
                                AppLanguage.text(context, 'Daily'),
                                style: t.labelMedium?.copyWith(
                                  color: Colors.white,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 18),
                    Text(
                      isoDate,
                      style: t.labelMedium?.copyWith(
                        color: const Color(0xFF60A5FA),
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 8),
                    if (reading != null) ...[
                      SelectableText(
                        reading.prediction,
                        style: t.bodyMedium?.copyWith(
                          color: Colors.white.withValues(alpha: .95),
                          height: 1.55,
                          fontSize: 14.5,
                        ),
                      ),
                    ] else if (predictions.isLoading) ...[
                      const Padding(
                        padding: EdgeInsets.symmetric(vertical: 12),
                        child: LinearProgressIndicator(
                          color: Color(0xFF38BDF8),
                          backgroundColor: Colors.white24,
                        ),
                      ),
                    ] else ...[
                      Text(
                        AppLanguage.text(
                          context,
                          predictions.hasError
                              ? 'Could not load the horoscope.'
                              : 'Today’s forecast has not been published for this sign.',
                        ),
                        style: t.bodyMedium?.copyWith(color: Colors.white70),
                      ),
                      const SizedBox(height: 6),
                      TextButton(
                        onPressed: () => ref.invalidate(rasiTodayProvider),
                        style: TextButton.styleFrom(
                          foregroundColor: const Color(0xFF38BDF8),
                        ),
                        child: Text(
                          AppLanguage.text(context, 'Retry horoscope'),
                        ),
                      ),
                    ],
                    if (luckyDetails.isNotEmpty) ...[
                      const SizedBox(height: 16),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: [
                          for (final (label, value) in luckyDetails)
                            DecoratedBox(
                              decoration: BoxDecoration(
                                color: Colors.white.withValues(alpha: .14),
                                borderRadius: BorderRadius.circular(14),
                              ),
                              child: Padding(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 10,
                                  vertical: 6,
                                ),
                                child: Text(
                                  '${AppLanguage.text(context, label)} · $value',
                                  style: t.labelMedium?.copyWith(
                                    color: Colors.white,
                                  ),
                                ),
                              ),
                            ),
                        ],
                      ),
                    ],
                    const SizedBox(height: 16),
                    SizedBox(
                      width: double.infinity,
                      child: isSavedRasi
                          ? Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 14,
                                vertical: 11,
                              ),
                              decoration: BoxDecoration(
                                color: const Color(0xFF10B981),
                                borderRadius: BorderRadius.circular(16),
                              ),
                              child: Row(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  const Icon(
                                    Icons.check_circle_rounded,
                                    size: 18,
                                    color: Colors.white,
                                  ),
                                  const SizedBox(width: 8),
                                  Flexible(
                                    child: Text(
                                      AppLanguage.text(
                                        context,
                                        'My Rasi · Daily Alerts On',
                                      ),
                                      style: t.labelLarge?.copyWith(
                                        color: Colors.white,
                                        fontWeight: FontWeight.w800,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            )
                          : FilledButton.icon(
                              onPressed: _saving ? null : () => _save(entry),
                              style: FilledButton.styleFrom(
                                backgroundColor: Colors.white,
                                foregroundColor: const Color(0xFF0A3285),
                                disabledBackgroundColor: Colors.white70,
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 16,
                                  vertical: 12,
                                ),
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(16),
                                ),
                              ),
                              icon: const Icon(
                                Icons.notifications_active_rounded,
                                size: 18,
                              ),
                              label: Text(
                                AppLanguage.text(
                                  context,
                                  _saving ? 'Saving…' : 'Set as My Rasi',
                                ),
                                style: t.labelLarge?.copyWith(
                                  color: const Color(0xFF0A3285),
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                            ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  color: scheme.surface,
                  borderRadius: BorderRadius.circular(24),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: .04),
                      blurRadius: 14,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      AppLanguage.text(context, 'Panchang'),
                      style: t.titleLarge?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      locationText,
                      style: t.bodySmall?.copyWith(
                        color: AppColors.muted,
                        fontSize: 13,
                      ),
                    ),
                    const SizedBox(height: 10),
                    if (panchang.isLoading)
                      const LinearProgressIndicator()
                    else if (calendarDetails.isEmpty) ...[
                      Text(
                        AppLanguage.text(
                          context,
                          panchang.hasError
                              ? 'Could not load Panchang.'
                              : 'Panchang is unavailable today.',
                        ),
                      ),
                      TextButton(
                        onPressed: () => ref.invalidate(panchangTodayProvider),
                        child: Text(
                          AppLanguage.text(context, 'Retry Panchang'),
                        ),
                      ),
                    ] else ...[
                      if (calendar?.yoga?.trim().isNotEmpty == true)
                        Padding(
                          padding: const EdgeInsets.only(bottom: 4),
                          child: Text(
                            '${AppLanguage.text(context, 'Yoga')}: ${calendar!.yoga!.trim()}',
                            style: t.bodyMedium?.copyWith(fontSize: 14.5),
                          ),
                        ),
                      if (calendar?.karana?.trim().isNotEmpty == true)
                        Padding(
                          padding: const EdgeInsets.only(bottom: 12),
                          child: Text(
                            '${AppLanguage.text(context, 'Karana')}: ${calendar!.karana!.trim()}',
                            style: t.bodyMedium?.copyWith(fontSize: 14.5),
                          ),
                        ),
                      Wrap(
                        spacing: 16,
                        runSpacing: 8,
                        children: [
                          if (calendar?.tithi?.trim().isNotEmpty == true)
                            Text(
                              '${AppLanguage.text(context, 'Tithi')}: ${calendar!.tithi!.trim()}',
                              style: t.bodyMedium?.copyWith(fontSize: 14.5),
                            ),
                          if (calendar?.nakshatra?.trim().isNotEmpty == true)
                            Text(
                              '${AppLanguage.text(context, 'Nakshatra')}: ${calendar!.nakshatra!.trim()}',
                              style: t.bodyMedium?.copyWith(fontSize: 14.5),
                            ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Wrap(
                        spacing: 20,
                        runSpacing: 10,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: [
                          if (calendar?.sunrise?.trim().isNotEmpty == true)
                            Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Container(
                                  width: 28,
                                  height: 28,
                                  decoration: const BoxDecoration(
                                    color: Color(0xFFE0F2FE),
                                    shape: BoxShape.circle,
                                  ),
                                  child: const Center(
                                    child: _CelestialIcon(isSun: true),
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Text(
                                  '${AppLanguage.text(context, 'Sunrise')}: ${calendar!.sunrise!.trim()}',
                                  style: t.bodyMedium?.copyWith(fontSize: 14.5),
                                ),
                              ],
                            ),
                          if (calendar?.sunset?.trim().isNotEmpty == true)
                            Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Container(
                                  width: 28,
                                  height: 28,
                                  decoration: const BoxDecoration(
                                    color: Color(0xFFE0E7FF),
                                    shape: BoxShape.circle,
                                  ),
                                  child: const Center(
                                    child: _CelestialIcon(isSun: false),
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Text(
                                  '${AppLanguage.text(context, 'Sunset')}: ${calendar!.sunset!.trim()}',
                                  style: t.bodyMedium?.copyWith(fontSize: 14.5),
                                ),
                              ],
                            ),
                        ],
                      ),
                      if (calendar?.festival?.trim().isNotEmpty == true) ...[
                        const SizedBox(height: 10),
                        Text(
                          '${AppLanguage.text(context, 'Festival')}: ${calendar!.festival!.trim()}',
                          style: t.bodyMedium?.copyWith(
                            color: scheme.primary,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                    ],
                  ],
                ),
              ),
              const SizedBox(height: 18),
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
