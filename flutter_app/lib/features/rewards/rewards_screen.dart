import 'package:material_ui/material_ui.dart';

import '../../core/responsive/responsive.dart';

import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/theme/app_colors.dart';
import '../../core/theme/app_spacing.dart';
import '../../data/models/rewards_model.dart';
import '../../providers/app_providers.dart';
import '../../providers/rewards_provider.dart';
import '../../widgets/async_views.dart';

/// Daily streak + check-in and the refer-a-friend system.
class RewardsScreen extends ConsumerWidget {
  const RewardsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final streak = ref.watch(streakProvider);
    final referral = ref.watch(referralProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('Rewards')),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(streakProvider);
          ref.invalidate(referralProvider);
        },
        child: ListView(
          padding: context.listPadding,
          children: [
            streak.when(
              loading: () => const LoadingView(),
              error: (e, _) => ErrorView(
                message: e.toString(),
                onRetry: () => ref.invalidate(streakProvider),
              ),
              data: (s) => _StreakCard(streak: s),
            ),
            const SizedBox(height: AppSpacing.xl),
            const _MoreActivitiesCard(),
            const SizedBox(height: AppSpacing.xl),
            referral.when(
              loading: () => const LoadingView(),
              error: (e, _) => ErrorView(
                message: e.toString(),
                onRetry: () => ref.invalidate(referralProvider),
              ),
              data: (r) => _ReferralCard(referral: r),
            ),
          ],
        ),
      ),
    );
  }
}

class _MoreActivitiesCard extends StatelessWidget {
  const _MoreActivitiesCard();

  static const _items = [
    (Icons.event_available_rounded, 'ଦୈନିକ ଚେକ୍-ଇନ୍ ବିବରଣୀ', '/check-in'),
    (Icons.quiz_outlined, 'ଦୈନିକ ଜାତ୍ରା କୁଇଜ୍', '/quiz'),
    (Icons.poll_outlined, 'ସମ୍ପ୍ରଦାୟ ସର୍ଭେ', '/polls'),
    (Icons.calendar_month_rounded, 'ଜାତ୍ରା କ୍ୟାଲେଣ୍ଡର୍', '/events'),
    (Icons.card_giftcard_outlined, 'ଶୁଭେଚ୍ଛା କାର୍ଡ ତିଆରି', '/greeting-card'),
  ];

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Column(
        children: [
          for (final item in _items)
            ListTile(
              leading: Icon(item.$1, color: AppColors.brown),
              title: Text(item.$2),
              trailing: const Icon(Icons.chevron_right_rounded),
              onTap: () => context.push(item.$3),
            ),
        ],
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

  Future<void> _checkIn() async {
    setState(() => _busy = true);
    try {
      final earned = await ref.read(rewardsRepositoryProvider).checkIn();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            earned > 0
                ? 'Checked in! +$earned points'
                : 'Already checked in today',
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
    // Show the current week as 7 dots; filled = days already in the streak.
    final filled = s.streak % 7 == 0 && s.streak > 0 ? 7 : s.streak % 7;
    return Card(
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
                Text('${s.streak}', style: t.displaySmall),
                const SizedBox(width: AppSpacing.sm),
                Text('day streak', style: t.bodyMedium),
                const Spacer(),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text(
                      '${s.points}',
                      style: t.titleLarge?.copyWith(color: AppColors.brown),
                    ),
                    Text('points', style: t.bodySmall),
                  ],
                ),
              ],
            ),
            const SizedBox(height: AppSpacing.lg),
            Row(
              children: List.generate(7, (i) {
                final done = i < filled;
                return Expanded(
                  child: Container(
                    height: 8,
                    margin: EdgeInsets.only(right: i == 6 ? 0 : AppSpacing.xs),
                    decoration: BoxDecoration(
                      color: done
                          ? AppColors.amber
                          : Theme.of(context)
                                .colorScheme
                                .surfaceContainerHighest,
                      borderRadius: BorderRadius.circular(AppSpacing.rPill),
                    ),
                  ),
                );
              }),
            ),
            const SizedBox(height: AppSpacing.sm),
            Text(
              'Check in every day to keep your streak. +${s.rewardPerCheckIn} points per day.',
              style: t.bodySmall,
            ),
            const SizedBox(height: AppSpacing.lg),
            FilledButton(
              onPressed: (s.checkedInToday || _busy) ? null : _checkIn,
              child: Text(
                s.checkedInToday ? 'Checked in today ✓' : 'Check in today',
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ReferralCard extends ConsumerStatefulWidget {
  const _ReferralCard({required this.referral});
  final ReferralModel referral;
  @override
  ConsumerState<_ReferralCard> createState() => _ReferralCardState();
}

class _ReferralCardState extends ConsumerState<_ReferralCard> {
  final _code = TextEditingController();
  bool _busy = false;

  @override
  void dispose() {
    _code.dispose();
    super.dispose();
  }

  void _copy(String text, String label) {
    Clipboard.setData(ClipboardData(text: text));
    ScaffoldMessenger.of(context)
        .showSnackBar(SnackBar(content: Text('$label copied')));
  }

  Future<void> _apply() async {
    final code = _code.text.trim();
    if (code.isEmpty) return;
    setState(() => _busy = true);
    try {
      final earned = await ref.read(rewardsRepositoryProvider).applyCode(code);
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text('Code applied! +$earned points')));
      ref.invalidate(referralProvider);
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
    final r = widget.referral;
    final t = Theme.of(context).textTheme;
    final scheme = Theme.of(context).colorScheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.xl),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Invite friends', style: t.titleLarge),
            const SizedBox(height: AppSpacing.xs),
            Text(
              'Earn ${r.rewardPerReferral} points for every friend who joins with your code.',
              style: t.bodySmall,
            ),
            const SizedBox(height: AppSpacing.lg),
            Container(
              padding: const EdgeInsets.symmetric(
                horizontal: AppSpacing.lg,
                vertical: AppSpacing.md,
              ),
              decoration: BoxDecoration(
                color: scheme.surfaceContainerHighest,
                borderRadius: BorderRadius.circular(AppSpacing.rMd),
                border: Border.all(
                  color: AppColors.brown.withValues(alpha: 0.5),
                ),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      r.code,
                      style: t.headlineSmall?.copyWith(
                        letterSpacing: 3,
                        color: AppColors.brown,
                      ),
                    ),
                  ),
                  IconButton(
                    tooltip: 'Copy code',
                    icon: const Icon(Icons.copy_rounded),
                    onPressed: () => _copy(r.code, 'Code'),
                  ),
                ],
              ),
            ),
            const SizedBox(height: AppSpacing.md),
            OutlinedButton.icon(
              style: OutlinedButton.styleFrom(
                minimumSize: const Size.fromHeight(48),
              ),
              icon: const Icon(Icons.share_rounded),
              label: const Text('Copy invite message'),
              onPressed: () => _copy(r.shareText, 'Invite message'),
            ),
            const SizedBox(height: AppSpacing.lg),
            Row(
              children: [
                Expanded(
                  child: _stat(
                    context,
                    '${r.totalReferrals}',
                    'Friends joined',
                  ),
                ),
                const SizedBox(width: AppSpacing.md),
                Expanded(
                  child: _stat(context, '${r.pointsEarned}', 'Points earned'),
                ),
              ],
            ),
            if (r.canApplyCode) ...[
              const SizedBox(height: AppSpacing.xl),
              const Divider(),
              const SizedBox(height: AppSpacing.md),
              Text('Have a friend\'s code?', style: t.titleMedium),
              const SizedBox(height: AppSpacing.sm),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _code,
                      textCapitalization: TextCapitalization.characters,
                      decoration: const InputDecoration(hintText: 'Enter code'),
                    ),
                  ),
                  const SizedBox(width: AppSpacing.sm),
                  SizedBox(
                    width: 96,
                    child: FilledButton(
                      onPressed: _busy ? null : _apply,
                      child: const Text('Apply'),
                    ),
                  ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _stat(BuildContext context, String value, String label) {
    final t = Theme.of(context).textTheme;
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(AppSpacing.rMd),
        border: Border.all(
          color: Theme.of(context).colorScheme.outline.withValues(alpha: 0.4),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(value, style: t.titleLarge?.copyWith(color: AppColors.brown)),
          Text(label, style: t.bodySmall),
        ],
      ),
    );
  }
}
