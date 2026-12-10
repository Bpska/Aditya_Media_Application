import '../../core/theme/stitch_icons.dart';
import '../../core/config/app_language.dart';

import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/theme/app_colors.dart';
import '../../widgets/design_widgets.dart';
import '../../providers/rewards_provider.dart';
import '../../providers/app_providers.dart';
import '../../providers/auth_controller.dart';

class ServicesScreen extends ConsumerStatefulWidget {
  const ServicesScreen({super.key});
  @override
  ConsumerState<ServicesScreen> createState() => _ServicesScreenState();
}

class _ServicesScreenState extends ConsumerState<ServicesScreen> {
  bool _claiming = false;
  Future<void> _claim() async {
    if (ref.read(authControllerProvider).user == null) {
      context.push('/login');
      return;
    }
    setState(() => _claiming = true);
    try {
      await ref.read(rewardsRepositoryProvider).checkIn();
      ref.invalidate(streakProvider);
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _claiming = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final auth = ref.watch(authControllerProvider);
    final streak = auth.user == null ? null : ref.watch(streakProvider);
    final data = streak?.asData?.value;
    final count = (data?.streak ?? 0).clamp(0, 7);
    final today = count == 0 ? 0 : count - 1;
    final tools = [
      (
        StitchIcons.quiz,
        'Daily Jatra Quiz',
        'Answer today?s questions and earn points',
        '/quiz',
        AppColors.amber,
      ),
      (
        StitchIcons.poll,
        'Community Poll',
        'Vote on weekly cultural topics',
        '/polls',
        AppColors.success,
      ),
      (
        StitchIcons.event,
        'Jatra Event Calendar',
        'Upcoming shows & stage schedules',
        '/events',
        AppColors.crimson,
      ),
      (
        StitchIcons.celebration,
        'Greeting Card Studio',
        'Create & share festival wishes',
        '/greeting-card',
        AppColors.amber,
      ),
      (
        StitchIcons.verified_user,
        'Kalyan Bima Insurance',
        'Manage coverage & policy card',
        '/insurance',
        AppColors.crimson,
      ),
      (
        Icons.workspace_premium_outlined,
        'Subscriptions & Plus',
        'Membership plans & ad-free reading',
        '/subscriptions',
        AppColors.amber,
      ),
      (
        StitchIcons.emoji_events,
        'Rewards',
        'Balance, daily streak and referrals',
        '/rewards',
        AppColors.amber,
      ),
      (
        Icons.location_on_outlined,
        'Village Directory',
        'Find villages and suggest corrections',
        '/villages',
        AppColors.success,
      ),
    ];
    return Scaffold(
      appBar: DesignHeader(
        'Services',
        subtitle: 'Rewards, events & artist tools',
        back: false,
        actions: [
          InkWell(
            onTap: () => context.push('/profile'),
            onLongPress: () => showModalBottomSheet(
              context: context,
              showDragHandle: true,
              builder: (c) => SafeArea(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    ListTile(
                      title: const Text('Village Directory'),
                      onTap: () {
                        Navigator.pop(c);
                        context.push('/villages');
                      },
                    ),
                    ListTile(
                      title: const Text('Rewards'),
                      onTap: () {
                        Navigator.pop(c);
                        context.push('/rewards');
                      },
                    ),
                  ],
                ),
              ),
            ),
            child: Container(
              width: 40,
              height: 40,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: AppColors.card,
                border: Border.all(color: AppColors.outline),
              ),
              child: Text(
                (auth.user?.name?.isNotEmpty ?? false)
                    ? auth.user!.name!.characters.first
                    : 'A',
                style: t.titleMedium,
              ),
            ),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          if (auth.user != null) {
            ref.invalidate(streakProvider);
            try {
              await ref.read(streakProvider.future);
            } catch (_) {
              /* Screen shows the error. */
            }
          }
        },
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: designListPadding,
          children: [
            DesignCard(
              color: AppColors.brown,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(
                        StitchIcons.local_fire_department,
                        size: 24,
                        fill: 1,
                        color: AppColors.amber,
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          '${data?.streak ?? 0} Day Streak · ${data?.points ?? 0} Pts',
                          style: t.titleMedium?.copyWith(color: Colors.white),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      for (int i = 0; i < 7; i++)
                        Expanded(
                          child: Column(
                            children: [
                              AnimatedContainer(
                                duration: const Duration(milliseconds: 180),
                                width: 28,
                                height: 28,
                                alignment: Alignment.center,
                                decoration: BoxDecoration(
                                  shape: BoxShape.circle,
                                  color:
                                      i < today ||
                                          i == today &&
                                              data?.checkedInToday == true
                                      ? AppColors.success
                                      : i == today
                                      ? AppColors.amber
                                      : null,
                                  border: i > today
                                      ? Border.all(
                                          color: AppColors.amber.withValues(
                                            alpha: .4,
                                          ),
                                        )
                                      : null,
                                ),
                                child: i <= today
                                    ? Icon(
                                        i < today ||
                                                data?.checkedInToday == true
                                            ? StitchIcons.check
                                            : StitchIcons.star,
                                        size: 16,
                                        color: AppColors.ink,
                                      )
                                    : Text(
                                        '${i + 1}',
                                        style: t.labelSmall?.copyWith(
                                          color: Colors.white.withValues(
                                            alpha: .75,
                                          ),
                                        ),
                                      ),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                ['M', 'T', 'W', 'T', 'F', 'S', 'S'][i],
                                style: t.labelSmall?.copyWith(
                                  color: i == today
                                      ? AppColors.amber
                                      : Colors.white.withValues(alpha: .8),
                                ),
                              ),
                            ],
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton(
                      style: FilledButton.styleFrom(
                        minimumSize: const Size(0, 34),
                        padding: const EdgeInsets.symmetric(vertical: 10),
                        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                        shape: const StadiumBorder(),
                        textStyle: t.labelSmall,
                      ),
                      onPressed: _claiming || data?.checkedInToday == true
                          ? null
                          : streak?.hasError == true
                          ? () => ref.invalidate(streakProvider)
                          : _claim,
                      child: Text(
                        auth.user == null
                            ? 'Sign in to claim points'
                            : streak?.hasError == true
                            ? 'Retry rewards'
                            : data?.checkedInToday == true
                            ? 'Daily Points Claimed'
                            : _claiming
                            ? 'Claiming…'
                            : 'Claim Daily +${data?.rewardPerCheckIn ?? 5} Points',
                      ),
                    ),
                  ),
                  if (streak?.hasError == true)
                    Padding(
                      padding: const EdgeInsets.only(top: 8),
                      child: Text(
                        'Connect to load your rewards.',
                        style: t.bodySmall?.copyWith(color: Colors.white70),
                      ),
                    ),
                ],
              ),
            ),
            const SizedBox(height: 24),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 4),
              child: Text(
                'COMMUNITY & ARTIST TOOLS',
                style: t.labelSmall?.copyWith(color: AppColors.muted),
              ),
            ),
            const SizedBox(height: 8),
            DesignCard(
              padding: EdgeInsets.zero,
              child: Column(
                children: [
                  for (int i = 0; i < tools.length; i++) ...[
                    if (i > 0)
                      const Divider(height: 1, color: AppColors.outline),
                    InkWell(
                      onTap: () => context.push(
                        tools[i].$4 == '/rewards' && auth.user == null
                            ? '/login'
                            : tools[i].$4,
                      ),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 16,
                          vertical: 12,
                        ),
                        child: Row(
                          children: [
                            Icon(
                              tools[i].$1,
                              color: tools[i].$5,
                              size: 22,
                              fill: i == 0 ? 1 : 0,
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    AppLanguage.text(context, tools[i].$2),
                                    style: t.titleMedium,
                                  ),
                                  Text(tools[i].$3, style: t.bodySmall),
                                ],
                              ),
                            ),
                            const Icon(
                              StitchIcons.chevron_right,
                              size: 18,
                              color: AppColors.muted,
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
