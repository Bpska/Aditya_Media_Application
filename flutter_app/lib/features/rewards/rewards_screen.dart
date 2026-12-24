import 'package:material_ui/material_ui.dart';

import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/config/app_language.dart';
import '../../core/config/env.dart';
import '../../core/network/dio_client.dart';
import '../../core/theme/app_colors.dart';
import '../../widgets/design_widgets.dart';
import '../../core/theme/app_spacing.dart';
import '../../data/models/rewards_model.dart';
import '../../providers/app_providers.dart';
import '../../providers/auth_controller.dart';
import '../../providers/rewards_provider.dart';
import '../../widgets/async_views.dart';
import '../../widgets/liquid_glass.dart';
import '../../widgets/share_text.dart';

/// Unified Rewards (Rewards) dashboard:
/// 1. Wallet & Daily Streak (9 pts/day auto-claimed on daily login when enabled)
/// 2. Cashback / Claim Status & Redeemable Rewards
/// 3. Invite & Refer
class RewardsScreen extends ConsumerStatefulWidget {
  const RewardsScreen({super.key});

  @override
  ConsumerState<RewardsScreen> createState() => _RewardsScreenState();
}

class _RewardsScreenState extends ConsumerState<RewardsScreen> {
  @override
  Widget build(BuildContext context) {
    if (ref.watch(authControllerProvider).user == null) {
      return Scaffold(
        appBar: const DesignHeader('Rewards'),
        body: EmptyView(
          message: 'Sign in to earn rewards',
          subtitle: 'Play the daily quiz, invite friends, and redeem points.',
          actionLabel: 'Sign in',
          onAction: () => context.push('/login'),
        ),
      );
    }
    final streak = ref.watch(streakProvider);
    final referral = ref.watch(referralProvider);
    final catalog = ref.watch(rewardsCatalogProvider);
    final redemptions = ref.watch(myRedemptionsProvider);

    return Scaffold(
      appBar: const DesignHeader('Rewards'),
      body: RefreshIndicator(
        onRefresh: () async {
          try {
            await Future.wait([
              ref.refresh(streakProvider.future),
              ref.refresh(referralProvider.future),
              ref.refresh(rewardsCatalogProvider.future),
              ref.refresh(myRedemptionsProvider.future),
            ]);
          } catch (_) {
            // The affected section displays its retry control.
          }
        },
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 36),
          children: [
            _WalletSummaryCard(
              points: streak.value?.points,
              referrals: referral.asData?.value.totalReferrals ?? 0,
              streakDays: streak.asData?.value.streak ?? 0,
            ),
            const SizedBox(height: 12),
            DesignCard(
              padding: const EdgeInsets.all(12),
              child: Row(
                children: [
                  Expanded(
                    child: FilledButton.icon(
                      onPressed: () => context.push('/quiz'),
                      icon: const Icon(Icons.quiz_outlined),
                      label: Text(AppLanguage.text(context, 'Play quiz')),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: () => context.push('/check-in'),
                      icon: const Icon(Icons.event_available_outlined),
                      label: Text(AppLanguage.text(context, 'Check-in')),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: AppSpacing.lg),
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
              points: streak.value?.points,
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
    (Icons.calendar_month_rounded, 'Jatra Event Calendar', '/events'),
    (Icons.card_giftcard_outlined, 'Greeting Card Studio', '/greeting-card'),
  ];

  @override
  Widget build(BuildContext context) {
    return DesignCard(
      padding: EdgeInsets.zero,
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
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(DioClient.toApiException(e).message)),
      );
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final s = widget.streak;
    final t = Theme.of(context).textTheme;
    return DesignCard(
      padding: EdgeInsets.zero,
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
                Text(
                  AppLanguage.text(context, 'day streak'),
                  style: t.bodyMedium,
                ),
                const Spacer(),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text(
                      '${s.points}',
                      style: t.titleLarge?.copyWith(color: AppColors.brown),
                    ),
                    Text(
                      AppLanguage.text(context, 'points'),
                      style: t.bodySmall,
                    ),
                  ],
                ),
              ],
            ),
            const SizedBox(height: AppSpacing.lg),
            Row(
              children: List.generate(7, (i) {
                final dayNum = i + 1; // 1=Mon..7=Sun
                final done = s.checkedInWeekdays.contains(dayNum);
                final isToday = dayNum == s.todayWeekday;
                return Expanded(
                  child: Column(
                    children: [
                      Container(
                        height: 8,
                        margin: EdgeInsets.only(
                          right: i == 6 ? 0 : AppSpacing.xs,
                        ),
                        decoration: BoxDecoration(
                          color: done
                              ? AppColors.success
                              : isToday
                              ? AppColors.amber
                              : Theme.of(context)
                                    .colorScheme
                                    .surfaceContainerHighest,
                          borderRadius: BorderRadius.circular(AppSpacing.rPill),
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        ['M', 'T', 'W', 'T', 'F', 'S', 'S'][i],
                        style: t.labelSmall?.copyWith(
                          fontSize: 10,
                          fontWeight: isToday
                              ? FontWeight.w800
                              : FontWeight.w500,
                          color: isToday ? AppColors.brown : AppColors.muted,
                        ),
                      ),
                    ],
                  ),
                );
              }),
            ),
            const SizedBox(height: AppSpacing.sm),
            Text(
              s.streakEnabled
                  ? 'Check in daily to earn +${s.rewardPerCheckIn} points.'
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
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(DioClient.toApiException(e).message)),
      );
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final r = widget.referral;
    final t = Theme.of(context).textTheme;
    final scheme = Theme.of(context).colorScheme;
    return DesignCard(
      padding: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.xl),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              AppLanguage.text(context, 'Invite & Refer'),
              style: t.titleLarge,
            ),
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
              label: Text(AppLanguage.text(context, 'Share invite')),
              onPressed: () => shareText(
                context,
                '${r.shareText.split(RegExp(r'\shttps?://')).first}\n\n${Env.appDownloadUrl}',
                title: 'Join Aditya Media',
              ),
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
              Text(
                AppLanguage.text(context, 'Have a friend\'s code?'),
                style: t.titleMedium,
              ),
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
                      child: Text(AppLanguage.text(context, 'Apply')),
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
    required this.points,
    required this.catalog,
    required this.redemptions,
    required this.onRedeemed,
  });

  final int? points;
  final AsyncValue<List<Map<String, dynamic>>> catalog;
  final AsyncValue<List<Map<String, dynamic>>> redemptions;
  final VoidCallback onRedeemed;

  @override
  ConsumerState<_CashbackClaimCard> createState() => _CashbackClaimCardState();
}

class _CashbackClaimCardState extends ConsumerState<_CashbackClaimCard> {
  String? _busyId;

  Future<void> _redeem(String id, String title) async {
    if (_busyId != null) return;
    final confirm = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(AppLanguage.text(context, 'Claim reward?')),
        content: Text('Use your points to claim $title?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: Text(AppLanguage.text(context, 'Cancel')),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: Text(AppLanguage.text(context, 'Claim')),
          ),
        ],
      ),
    );
    if (!mounted || confirm != true || _busyId != null) return;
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
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(DioClient.toApiException(e).message)),
        );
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

    return DesignCard(
      padding: EdgeInsets.zero,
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
              'Redeem your Rewards points and track claim status.',
              style: t.bodySmall,
            ),
            const SizedBox(height: AppSpacing.md),
            if (widget.catalog.isLoading || widget.redemptions.isLoading)
              const LinearProgressIndicator(),
            if (widget.catalog.hasError)
              TextButton(
                onPressed: () => ref.invalidate(rewardsCatalogProvider),
                child: Text(AppLanguage.text(context, 'Retry reward catalog')),
              ),
            if (widget.redemptions.hasError)
              TextButton(
                onPressed: () => ref.invalidate(myRedemptionsProvider),
                child: Text(AppLanguage.text(context, 'Retry claim history')),
              ),
            if (widget.catalog.hasValue && items.isEmpty)
              Text(
                'No rewards are currently in stock.',
                style: t.bodySmall?.copyWith(color: AppColors.muted),
              ),
            for (final reward in items)
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: const Icon(
                  Icons.redeem_rounded,
                  color: AppColors.brown,
                ),
                title: Text(reward['title'] as String? ?? 'Reward'),
                subtitle: Text(
                  [
                    '${reward['costPoints'] ?? 0} points',
                    if (reward['description'] case final String description)
                      description,
                    if (widget.points != null &&
                        widget.points! < (reward['costPoints'] as num? ?? 0))
                      'Earn more points to claim',
                  ].join('\n'),
                ),
                trailing: FilledButton(
                  onPressed:
                      _busyId != null ||
                          widget.points == null ||
                          widget.points! < (reward['costPoints'] as num? ?? 0)
                      ? null
                      : () => _redeem(
                          reward['id'] as String,
                          reward['title'] as String? ?? 'Reward',
                        ),
                  child: Text(
                    _busyId == reward['id']
                        ? '…'
                        : AppLanguage.text(context, 'Claim'),
                  ),
                ),
              ),
            if (claims.isNotEmpty) ...[
              const Divider(height: 24),
              Text(
                AppLanguage.text(context, 'Recent Claims'),
                style: t.titleSmall,
              ),
              const SizedBox(height: 6),
              for (final claim in claims)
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
                      claim['fulfilledAt'] == null ? 'PENDING' : 'FULFILLED',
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

class _WalletSummaryCard extends StatelessWidget {
  final int? points;
  final int referrals;
  final int streakDays;

  const _WalletSummaryCard({
    required this.points,
    required this.referrals,
    required this.streakDays,
  });

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return DecoratedBox(
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF192B60), Color(0xFF554395), Color(0xFF1A62A2)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(20),
      ),
      child: LiquidGlass(
        dark: true,
        blur: false,
        tintOpacity: .24,
        borderRadius: BorderRadius.circular(20),
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(
                  Icons.account_balance_wallet_outlined,
                  color: Color(0xFF00BAF2),
                  size: 20,
                ),
                const SizedBox(width: 8),
                Text(
                  AppLanguage.text(context, 'My Wallet'),
                  style: t.labelLarge?.copyWith(
                    color: Colors.white70,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              points == null ? '—' : '$points points',
              style: t.headlineMedium?.copyWith(
                color: Colors.white,
                fontWeight: FontWeight.w800,
              ),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(child: _statPill('Referrals', '$referrals joined')),
                const SizedBox(width: 10),
                Expanded(child: _statPill('Daily Streak', '$streakDays days')),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _statPill(String label, String value) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
    decoration: BoxDecoration(
      color: Colors.white.withValues(alpha: 0.12),
      borderRadius: BorderRadius.circular(12),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: const TextStyle(color: Colors.white70, fontSize: 11),
        ),
        const SizedBox(height: 2),
        Text(
          value,
          style: const TextStyle(
            color: Colors.white,
            fontSize: 13,
            fontWeight: FontWeight.w700,
          ),
        ),
      ],
    ),
  );
}
