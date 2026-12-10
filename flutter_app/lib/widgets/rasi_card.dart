import 'package:material_ui/material_ui.dart';

import '../core/theme/app_colors.dart';
import '../core/theme/app_spacing.dart';
import '../core/config/rasi_catalog.dart';
import '../data/models/rasi_model.dart';

/// Splits a free-text prediction into up to [count] sentence-ish chunks for the
/// career/finance/love/relationship rows. The backend (`AstrologyRasi`) only
/// stores one `prediction` string per rasi — it has no per-category fields —
/// so this is a best-effort split rather than four independent predictions.
/// TODO(backend): add dedicated career/finance/love/relationship fields to
/// `AstrologyRasi` so each row can show its own text instead of a shared split.
List<String> splitPredictionIntoRows(String prediction, int count) {
  final parts = prediction
      .split(RegExp(r'(?<=[.!?।])\s+'))
      .where((s) => s.trim().isNotEmpty)
      .toList();
  if (parts.isEmpty) return List.filled(count, prediction);
  if (parts.length >= count) return parts.sublist(0, count);
  return List.generate(count, (i) => parts[i % parts.length]);
}

/// Compact 3x4-grid tile for a single rasi ("୧୨ ରାଶି" section).
class RasiGridTile extends StatelessWidget {
  const RasiGridTile({
    super.key,
    required this.entry,
    required this.selected,
    required this.onTap,
  });
  final RasiEntry entry;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return InkWell(
      borderRadius: BorderRadius.circular(AppSpacing.rMd),
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(
          vertical: AppSpacing.md,
          horizontal: AppSpacing.xs,
        ),
        decoration: BoxDecoration(
          color: selected
              ? AppColors.amber.withValues(alpha: 0.14)
              : Theme.of(context).colorScheme.surface,
          borderRadius: BorderRadius.circular(AppSpacing.rMd),
          border: Border.all(
            color: selected
                ? AppColors.amber
                : Theme.of(context).colorScheme.outline.withValues(alpha: 0.4),
          ),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            CircleAvatar(
              radius: 20,
              backgroundColor: AppColors.amber.withValues(alpha: 0.18),
              child: Icon(entry.icon, color: AppColors.brown, size: 20),
            ),
            const SizedBox(height: AppSpacing.xs),
            Text(entry.odia, style: t.labelLarge, textAlign: TextAlign.center),
            Text(
              entry.english,
              style: t.bodySmall,
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    );
  }
}

/// "ମୋ ରାଶି" (My Rasi) highlighted card at the top of the Astrology screen:
/// large icon in an amber circle, name, a star rating, the change-rasi link,
/// 3 stat chips (lucky number / colour / nakshatra) and career/finance/love/
/// relationship 2x2 rows.
class MyRasiCard extends StatelessWidget {
  const MyRasiCard({super.key, required this.rasi, required this.onChangeRasi});
  final RasiModel rasi;
  final VoidCallback onChangeRasi;

  // Deterministic placeholder rating (no `rating` field on AstrologyRasi yet).
  double get _rating =>
      3.5 + (rasi.rasi.codeUnits.fold<int>(0, (a, b) => a + b) % 15) / 10;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final entry = RasiCatalog.byKey(rasi.rasi);
    final rows = splitPredictionIntoRows(rasi.prediction, 4);
    const categories = [
      (Icons.work_outline_rounded, 'କର୍ମ କ୍ଷେତ୍ର / Career'),
      (Icons.payments_outlined, 'ଆର୍ଥିକ / Finance'),
      (Icons.favorite_outline_rounded, 'ପ୍ରେମ / Love'),
      (Icons.handshake_outlined, 'ସମ୍ପର୍କ / Relationship'),
    ];
    return Card(
      color: AppColors.amber.withValues(alpha: 0.08),
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.lg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                CircleAvatar(
                  radius: 28,
                  backgroundColor: AppColors.amber,
                  child: Icon(entry.icon, color: AppColors.n0, size: 28),
                ),
                const SizedBox(width: AppSpacing.lg),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'ମୋ ରାଶି',
                        style: t.bodySmall?.copyWith(color: AppColors.brown),
                      ),
                      Text(
                        '${entry.odia} · ${entry.english}',
                        style: t.titleMedium,
                      ),
                      Row(
                        children: [
                          ...List.generate(5, (i) {
                            final filled = i < _rating.round();
                            return Icon(
                              filled
                                  ? Icons.star_rounded
                                  : Icons.star_border_rounded,
                              color: AppColors.amber,
                              size: 16,
                            );
                          }),
                        ],
                      ),
                    ],
                  ),
                ),
                TextButton(
                  onPressed: onChangeRasi,
                  child: const Text('ବଦଳାନ୍ତୁ'),
                ),
              ],
            ),
            const SizedBox(height: AppSpacing.md),
            Wrap(
              spacing: AppSpacing.sm,
              runSpacing: AppSpacing.sm,
              children: [
                _statChip(context, Icons.tag_rounded, rasi.luckyNumber ?? '—'),
                _statChip(
                  context,
                  Icons.palette_outlined,
                  rasi.luckyColor ?? '—',
                ),
                _statChip(
                  context,
                  Icons.nightlight_round,
                  rasi.luckyStar ?? '—',
                ),
              ],
            ),
            const SizedBox(height: AppSpacing.lg),
            GridView.count(
              crossAxisCount: 2,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              childAspectRatio: 3.1,
              mainAxisSpacing: AppSpacing.sm,
              crossAxisSpacing: AppSpacing.sm,
              children: List.generate(4, (i) {
                final (icon, label) = categories[i];
                return Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Icon(icon, size: 18, color: AppColors.brown),
                    const SizedBox(width: AppSpacing.xs),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(label, style: t.labelSmall),
                          Text(
                            rows[i],
                            style: t.bodySmall,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ],
                      ),
                    ),
                  ],
                );
              }),
            ),
          ],
        ),
      ),
    );
  }

  Widget _statChip(BuildContext context, IconData icon, String text) =>
      Container(
        padding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.md,
          vertical: AppSpacing.xs,
        ),
        decoration: BoxDecoration(
          color: Theme.of(context).colorScheme.surfaceContainerHighest,
          borderRadius: BorderRadius.circular(AppSpacing.rPill),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 14, color: AppColors.brown),
            const SizedBox(width: AppSpacing.xs),
            Text(text, style: Theme.of(context).textTheme.bodySmall),
          ],
        ),
      );
}

/// Full prediction detail — shown in a bottom sheet when a grid tile is tapped.
class RasiDetailSheet extends StatelessWidget {
  const RasiDetailSheet({
    super.key,
    required this.rasi,
    required this.onSetAsMyRasi,
    required this.isMyRasi,
  });
  final RasiModel rasi;
  final VoidCallback onSetAsMyRasi;
  final bool isMyRasi;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final entry = RasiCatalog.byKey(rasi.rasi);
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.xl),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                CircleAvatar(
                  radius: 20,
                  backgroundColor: AppColors.amber.withValues(alpha: 0.18),
                  child: Icon(entry.icon, color: AppColors.brown),
                ),
                const SizedBox(width: AppSpacing.md),
                Text('${entry.odia} · ${entry.english}', style: t.titleLarge),
              ],
            ),
            const SizedBox(height: AppSpacing.lg),
            Text(rasi.prediction, style: t.bodyMedium),
            const SizedBox(height: AppSpacing.lg),
            Wrap(
              spacing: AppSpacing.sm,
              children: [
                if (rasi.luckyNumber != null)
                  _chip(context, 'ଶୁଭ ସଂଖ୍ୟା ${rasi.luckyNumber}'),
                if (rasi.luckyColor != null) _chip(context, rasi.luckyColor!),
                if (rasi.luckyStar != null) _chip(context, rasi.luckyStar!),
              ],
            ),
            const SizedBox(height: AppSpacing.xl),
            SizedBox(
              width: double.infinity,
              child: FilledButton(
                onPressed: isMyRasi ? null : onSetAsMyRasi,
                child: Text(
                  isMyRasi ? 'ଏହା ଆପଣଙ୍କ ରାଶି ✓' : 'ମୋ ରାଶି ଭାବେ ବାଛନ୍ତୁ',
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _chip(BuildContext context, String text) => Container(
    padding: const EdgeInsets.symmetric(
      horizontal: AppSpacing.md,
      vertical: AppSpacing.xs,
    ),
    decoration: BoxDecoration(
      color: Theme.of(context).colorScheme.surfaceContainerHighest,
      borderRadius: BorderRadius.circular(AppSpacing.rPill),
    ),
    child: Text(text, style: Theme.of(context).textTheme.bodySmall),
  );
}
