import 'package:material_ui/material_ui.dart';

import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/config/app_language.dart';
import '../../core/theme/app_colors.dart';
import '../../widgets/design_widgets.dart';
import '../../core/theme/app_spacing.dart';
import '../../data/models/rewards_model.dart';
import '../../providers/app_providers.dart';
import '../../providers/rewards_provider.dart';
import '../../widgets/async_views.dart';

/// Unified Puraskara (Rewards) dashboard:
/// 1. Wallet & Daily Streak (9 pts/day auto-claimed on daily login when enabled)
/// 2. Cashback / Claim Status & Redeemable Rewards
/// 3. Invite & Refer
class RewardsScreen extends ConsumerStatefulWidget {
  const RewardsScreen({super.key});

  @override
  ConsumerState<RewardsScreen> createState() => _RewardsScreenState();
}

class _RewardsScreenState extends ConsumerState<RewardsScreen> {
  bool _autoClaimed = false;

  @override
  Widget build(BuildContext context) {
    final streak = ref.watch(streakProvider);
    final referral = ref.watch(referralProvider);
    final catalog = ref.watch(rewardsCatalogProvider);
    final redemptions = ref.watch(myRedemptionsProvider);

    // Auto-claim daily login streak points (default 9 pts/day) when enabled by admin
    streak.whenData((s) {
      if (!_autoClaimed && s.streakEnabled && !s.checkedInToday) {
        _autoClaimed = true;
        final messenger = ScaffoldMessenger.of(context);
        Future.microtask(() async {
          try {
            final earned = await ref.read(rewardsRepositoryProvider).checkIn();
            if (!mounted) return;
            ref.invalidate(streakProvider);
            if (earned > 0) {
              messenger.showSnackBar(
                SnackBar(
                  content: Text('Daily login bonus claimed: +$earned points!'),
                ),
              );
            }
          } catch (_) {}
        });
      }
    });

    return Scaffold(
      appBar: DesignHeader(AppLanguage.text(context, 'Puraskara')),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(streakProvider);
          ref.invalidate(referralProvider);
          ref.invalidate(rewardsCatalogProvider);
          ref.invalidate(myRedemptionsProvider);
        },
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 112),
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
            _CashbackClaimCard(
              catalog: catalog,
              redemptions: redemptions,
              onRedeemed: () {
                ref.invalidate(streakProvider);
                ref.invalidate(rewardsCatalogProvider);
                ref.invalidate(myRedemptionsProvider);
              },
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
    (Icons.event_available_rounded, 'Daily Check-In Details', '/check-in'),
    (Icons.quiz_outlined, 'Dainika Quiz', '/quiz'),
    (Icons.calendar_month_rounded, 'Jatra Event Calendar', '/events'),
    (Icons.card_giftcard_outlined, 'Greeting Card Studio', '/greeting-card'),
  ];

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Column(
        children: [
          for (final item in _items)
            ListTile(
              leading: Icon(item.$1, color: AppColors.brown),
              title: Text(AppLanguage.text(context, item.$2)),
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
              s.streakEnabled
                  ? 'Auto-claimed on daily login: +${s.rewardPerCheckIn} points per day.'
                  : 'Daily streak rewards are currently paused by admin.',
              style: t.bodySmall,
            ),
            const SizedBox(height: AppSpacing.lg),
            FilledButton(
              onPressed: (!s.streakEnabled || s.checkedInToday || _busy)
                  ? null
                  : _checkIn,
              child: Text(
                !s.streakEnabled
                    ? 'Streak paused by admin'
                    : (s.checkedInToday
                          ? 'Claimed today ✓'
                          : 'Claim +${s.rewardPerCheckIn} pts'),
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
            Text(AppLanguage.text(context, 'Invite & Refer'), style: t.titleLarge),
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

class _CashbackClaimCard extends ConsumerStatefulWidget {
  const _CashbackClaimCard({
    required this.catalog,
    required this.redemptions,
    required this.onRedeemed,
  });

  final AsyncValue<List<Map<String, dynamic>>> catalog;
  final AsyncValue<List<Map<String, dynamic>>> redemptions;
  final VoidCallback onRedeemed;

  @override
  ConsumerState<_CashbackClaimCard> createState() => _CashbackClaimCardState();
}

class _CashbackClaimCardState extends ConsumerState<_CashbackClaimCard> {
  String? _busyId;

  Future<void> _redeem(String id, String title) async {
    setState(() => _busyId = id);
    try {
      await ref.read(rewardsRepositoryProvider).redeem(id);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Claimed "$title"! Check claim status below.')),
      );
      widget.onRedeemed();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _busyId = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final items = widget.catalog.asData?.value ?? const [];
    final claims = widget.redemptions.asData?.value ?? const [];

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.xl),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              AppLanguage.text(context, 'Cashback & Claim Status'),
              style: t.titleLarge,
            ),
            const SizedBox(height: AppSpacing.xs),
            Text(
              'Redeem your Puraskara points and track claim status.',
              style: t.bodySmall,
            ),
            const SizedBox(height: AppSpacing.md),
            if (items.isEmpty && claims.isEmpty)
              Text(
                'No active cashback offers or claims yet. Keep building your daily streak!',
                style: t.bodySmall?.copyWith(color: AppColors.muted),
              ),
            for (final reward in items.take(4))
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: const Icon(
                  Icons.redeem_rounded,
                  color: AppColors.brown,
                ),
                title: Text(reward['title'] as String? ?? 'Reward'),
                subtitle: Text('${reward['costPoints'] ?? 0} points'),
                trailing: FilledButton(
                  onPressed: _busyId == reward['id']
                      ? null
                      : () => _redeem(
                          reward['id'] as String,
                          reward['title'] as String? ?? 'Reward',
                        ),
                  child: Text(_busyId == reward['id'] ? '…' : 'Claim'),
                ),
              ),
            if (claims.isNotEmpty) ...[
              const Divider(height: 24),
              Text('Recent Claims', style: t.titleSmall),
              const SizedBox(height: 6),
              for (final claim in claims.take(5))
                ListTile(
                  dense: true,
                  contentPadding: EdgeInsets.zero,
                  title: Text(
                    (claim['reward'] as Map<String, dynamic>?)?['title']
                            as String? ??
                        'Reward Claim',
                  ),
                  subtitle: Text('${claim['pointsPaid'] ?? 0} pts'),
                  trailing: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 3,
                    ),
                    decoration: BoxDecoration(
                      color: AppColors.amber.withValues(alpha: 0.14),
                      borderRadius: BorderRadius.circular(99),
                    ),
                    child: Text(
                      (claim['status'] as String? ?? 'pending').toUpperCase(),
                      style: t.labelSmall?.copyWith(color: AppColors.brown),
                    ),
                  ),
                ),
            ],
          ],
        ),
      ),
    );
  }
}
