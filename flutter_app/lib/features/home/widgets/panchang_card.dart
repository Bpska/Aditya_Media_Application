import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_spacing.dart';

/// Model for today's panchang mini-card. Backed by placeholder data until a
/// panchang endpoint/repository exists.
class PanchangData {
  const PanchangData({
    required this.tithi,
    required this.nakshatra,
    required this.rahuKaal,
    required this.sunrise,
    required this.sunset,
  });
  final String tithi;
  final String nakshatra;
  final String rahuKaal;
  final String sunrise;
  final String sunset;
}

/// "ଆଜିର ପଞ୍ଜିକା" (today's panchang) mini-card with a "See Rasi Phal" link.
/// Spec section 5 (Home Feed).
class PanchangCard extends StatelessWidget {
  const PanchangCard({super.key, required this.data});
  final PanchangData data;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.lg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    'ଆଜିର ପଞ୍ଜିକା',
                    style: t.titleMedium?.copyWith(fontWeight: FontWeight.w700),
                  ),
                ),
                InkWell(
                  onTap: () => context.go('/astrology'),
                  child: const Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        'ରାଶି ଫଳ ଦେଖନ୍ତୁ',
                        style: TextStyle(
                          color: AppColors.amber,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      Icon(
                        Icons.chevron_right_rounded,
                        color: AppColors.amber,
                        size: 18,
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: AppSpacing.md),
            Wrap(
              spacing: AppSpacing.lg,
              runSpacing: AppSpacing.sm,
              children: [
                _stat(context, 'ତିଥି', data.tithi),
                _stat(context, 'ନକ୍ଷତ୍ର', data.nakshatra),
                _stat(context, 'ରାହୁ କାଳ', data.rahuKaal),
                _stat(context, 'ସୂର୍ଯ୍ୟୋଦୟ', data.sunrise),
                _stat(context, 'ସୂର୍ଯ୍ୟାସ୍ତ', data.sunset),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _stat(BuildContext context, String label, String value) {
    final t = Theme.of(context).textTheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(label, style: t.bodySmall?.copyWith(color: AppColors.n500)),
        Text(value, style: t.bodyMedium?.copyWith(fontWeight: FontWeight.w600)),
      ],
    );
  }
}
