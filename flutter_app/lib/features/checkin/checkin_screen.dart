import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/responsive/responsive.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_spacing.dart';
import '../../data/models/rewards_model.dart';
import '../../providers/app_providers.dart';
import '../../providers/rewards_provider.dart';
import '../../widgets/async_views.dart';

/// Screen 12 — Daily check-in / streak.
/// "ଦୈନିକ ଚେକ୍-ଇନ୍ ଓ ପଏଣ୍ଟ": brown streak card with a Mon-Sun row, the
/// "+10 points" claim banner, total-points card with a history link, a
/// reward-tier progress card and a digital-wellbeing usage mini progress bar.
///
/// Backed by `GET/POST /engagement/streak` + `/engagement/check-in`
/// (see RewardsRepository.streak/checkIn — same data as the Rewards tab,
/// this screen is the full-detail view the spec calls for).
class CheckInScreen extends ConsumerWidget {
  const CheckInScreen({super.key});

  static const _weekdays = [
    'ସୋମ',
    'ମଙ୍ଗଳ',
    'ବୁଧ',
    'ଗୁରୁ',
    'ଶୁକ୍ର',
    'ଶନି',
    'ରବି',
  ];

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final streak = ref.watch(streakProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('ଦୈନିକ ଚେକ୍-ଇନ୍ ଓ ପଏଣ୍ଟ')),
      body: RefreshIndicator(
        onRefresh: () async => ref.invalidate(streakProvider),
        child: streak.when(
          loading: () => const LoadingView(),
          error: (e, _) => ErrorView(
            message: e.toString(),
            onRetry: () => ref.invalidate(streakProvider),
          ),
          data: (s) => ListView(
            padding: context.listPadding,
            children: [
              _StreakCard(streak: s),
              const SizedBox(height: AppSpacing.lg),
              _TotalPointsCard(points: s.points),
              const SizedBox(height: AppSpacing.lg),
              _RewardTierCard(points: s.points),
              const SizedBox(height: AppSpacing.lg),
              const _DigitalWellbeingCard(),
            ],
          ),
        ),
      ),
    );
  }
}

class _StreakCard extends ConsumerStatefulWidget {
  const _StreakCard({required this.streak});
  final StreakModel streak;
  @override
  ConsumerState<_StreakCard> createState() => _StreakCardState();
}

class _StreakCardState extends ConsumerState<_StreakCard> {
  bool _busy = false;

  Future<void> _claim() async {
    setState(() => _busy = true);
    try {
      final earned = await ref.read(rewardsRepositoryProvider).checkIn();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            earned > 0
                ? 'ଆଜିର +$earned ପଏଣ୍ଟ ମିଳିଲା!'
                : 'ଆଜି ପୂର୍ବରୁ ଚେକ୍-ଇନ୍ ହୋଇଛି',
          ),
        ),
      );
      ref.invalidate(streakProvider);
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(e.toString())));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final s = widget.streak;
    final t = Theme.of(context).textTheme;
    // `weekday` is 1=Mon..7=Sun; the streak counts consecutive check-ins
    // ending today, so today's weekday is "filled" and the ones after it
    // this week are the still-outstanding days.
    final today = DateTime.now().weekday; // 1..7
    final daysToWeekFull = today == 7 ? 0 : 7 - today;

    return Card(
      color: AppColors.brown,
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.xl),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(
                  Icons.local_fire_department_rounded,
                  color: AppColors.amber,
                  size: 32,
                ),
                const SizedBox(width: AppSpacing.md),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '${s.streak} Day Streak',
                        style: t.titleLarge?.copyWith(color: AppColors.n0),
                      ),
                      Text(
                        daysToWeekFull > 0
                            ? 'ଆର $daysToWeekFull ଦିନରେ ସପ୍ତାହ ପୁରା'
                            : 'ଏହି ସପ୍ତାହ ପୁରା ହୋଇଛି!',
                        style: t.bodySmall?.copyWith(
                          color: AppColors.n0.withValues(alpha: 0.85),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: AppSpacing.lg),
            Row(
              children: List.generate(7, (i) {
                final dayNum = i + 1; // 1=Mon..7=Sun
                final isPast = dayNum < today;
                final isToday = dayNum == today;
                final isFuture = dayNum > today;
                // No per-day history endpoint exists yet, so days earlier
                // this week are approximated as checked-in (consistent with an
                // active streak); today reflects the real checkedInToday flag.
                final checked = isPast || (isToday && s.checkedInToday);
                return Expanded(
                  child: Padding(
                    padding: EdgeInsets.only(right: i == 6 ? 0 : AppSpacing.xs),
                    child: Column(
                      children: [
                        Container(
                          width: 28,
                          height: 28,
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: isToday
                                ? AppColors.amber
                                : (checked
                                      ? AppColors.amber.withValues(alpha: 0.4)
                                      : Colors.transparent),
                            border: Border.all(
                              color: isFuture
                                  ? AppColors.n0.withValues(alpha: 0.4)
                                  : AppColors.amber,
                            ),
                          ),
                          child: checked || isToday
                              ? Icon(
                                  Icons.check_rounded,
                                  size: 16,
                                  color: isToday ? AppColors.ink : AppColors.n0,
                                )
                              : null,
                        ),
                        const SizedBox(height: AppSpacing.xs),
                        Text(
                          CheckInScreen._weekdays[i],
                          style: t.labelSmall?.copyWith(
                            color: isToday
                                ? AppColors.amber
                                : AppColors.n0.withValues(alpha: 0.7),
                            fontWeight: isToday
                                ? FontWeight.w700
                                : FontWeight.w400,
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              }),
            ),
            const SizedBox(height: AppSpacing.lg),
            SizedBox(
              width: double.infinity,
              child: FilledButton(
                style: FilledButton.styleFrom(
                  backgroundColor: AppColors.amber,
                  foregroundColor: AppColors.ink,
                  disabledBackgroundColor: AppColors.amber.withValues(
                    alpha: 0.4,
                  ),
                ),
                onPressed: (s.checkedInToday || _busy) ? null : _claim,
                child: Text(
                  s.checkedInToday
                      ? 'ଆଜି ଚେକ୍-ଇନ୍ ହୋଇଗଲା ✓'
                      : 'ଆଜିର +${s.rewardPerCheckIn} ପଏଣ୍ଟ ନିଅନ୍ତୁ',
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _TotalPointsCard extends StatelessWidget {
  const _TotalPointsCard({required this.points});
  final int points;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.lg),
        child: Row(
          children: [
            const Icon(Icons.stars_rounded, color: AppColors.amber, size: 28),
            const SizedBox(width: AppSpacing.md),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '$points',
                    style: t.headlineSmall?.copyWith(color: AppColors.brown),
                  ),
                  Text('ମୋଟ ପଏଣ୍ଟ', style: t.bodySmall),
                ],
              ),
            ),
            TextButton(
              // TODO(backend): a points-ledger history endpoint exists
              // (`PointsLedger` model) but isn't exposed via a GET route yet —
              // wire this once `/engagement/points/history` ships.
              onPressed: () => ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('ଇତିହାସ ଶୀଘ୍ର ଆସୁଛି')),
              ),
              child: const Text('ଇତିହାସ'),
            ),
          ],
        ),
      ),
    );
  }
}

class _RewardTierCard extends StatelessWidget {
  const _RewardTierCard({required this.points});
  final int points;

  // TODO(backend): reward target should come from `GET /engagement/rewards`
  // (the rewards catalog) once the client picks a target reward to track;
  // using the cheapest active reward as a stand-in "VIP ଯାତ୍ରା ପାସ୍" target.
  static const _target = 500;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final progress = (points / _target).clamp(0.0, 1.0);
    final remaining = (_target - points).clamp(0, _target);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.lg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.card_giftcard_rounded, color: AppColors.brown),
                const SizedBox(width: AppSpacing.sm),
                Text('VIP ଯାତ୍ରା ପାସ୍', style: t.titleSmall),
              ],
            ),
            const SizedBox(height: AppSpacing.md),
            ClipRRect(
              borderRadius: BorderRadius.circular(AppSpacing.rPill),
              child: LinearProgressIndicator(
                value: progress,
                minHeight: 10,
                backgroundColor: Theme.of(context)
                    .colorScheme
                    .surfaceContainerHighest,
                valueColor: const AlwaysStoppedAnimation(AppColors.amber),
              ),
            ),
            const SizedBox(height: AppSpacing.sm),
            Text(
              remaining > 0
                  ? 'ଆଉ $remaining ପଏଣ୍ଟ ଦରକାର · ରିଡିମ୍ ମୂଲ୍ୟ $_target ପଏଣ୍ଟ'
                  : 'ଆପଣ ରିଡିମ୍ କରିପାରିବେ!',
              style: t.bodySmall,
            ),
          ],
        ),
      ),
    );
  }
}

class _DigitalWellbeingCard extends StatelessWidget {
  const _DigitalWellbeingCard();

  // TODO(backend): no screen-time/usage-tracking endpoint exists server-side;
  // this reads a device-local counter once one is wired up (e.g. via
  // `UsageStats`/screen-time platform channel). Shown as a static sample.
  static const _usedMinutes = 22;
  static const _limitMinutes = 60;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final progress = (_usedMinutes / _limitMinutes).clamp(0.0, 1.0);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.lg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(
                  Icons.hourglass_bottom_rounded,
                  color: AppColors.brown,
                ),
                const SizedBox(width: AppSpacing.sm),
                Text('ଡିଜିଟାଲ୍ ସୁସ୍ଥତା — ଆଜିର ବ୍ୟବହାର', style: t.titleSmall),
              ],
            ),
            const SizedBox(height: AppSpacing.md),
            ClipRRect(
              borderRadius: BorderRadius.circular(AppSpacing.rPill),
              child: LinearProgressIndicator(
                value: progress,
                minHeight: 8,
                backgroundColor: Theme.of(context)
                    .colorScheme
                    .surfaceContainerHighest,
                valueColor: const AlwaysStoppedAnimation(AppColors.success),
              ),
            ),
            const SizedBox(height: AppSpacing.sm),
            Text('$_usedMinutes / $_limitMinutes ମିନିଟ୍', style: t.bodySmall),
          ],
        ),
      ),
    );
  }
}
