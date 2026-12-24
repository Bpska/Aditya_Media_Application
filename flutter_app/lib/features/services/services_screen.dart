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
import '../home/home_screen.dart' show homeSettingsProvider;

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
      if (mounted) ref.invalidate(streakProvider);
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
    final todayWeekday = data?.todayWeekday ?? DateTime.now().weekday; // 1=Mon..7=Sun
    final checkedDays = data?.checkedInWeekdays ?? const <int>{};
    final homeSettings =
        ref.watch(homeSettingsProvider).asData?.value ?? const {};
    final rawModules = homeSettings['modules'];
    final modules = rawModules is Map
        ? rawModules.cast<String, dynamic>()
        : const <String, dynamic>{};
    bool isEnabled(String key, {bool defaultValue = true}) {
      final v = modules[key];
      return v is bool ? v : defaultValue;
    }

    final tools = [
      if (isEnabled('health'))
        (
          Icons.medical_services_outlined,
          'Medical & Doctor Consultancy',
          'Health updates & direct doctor consult',
          '/medical-consultancy',
          AppColors.success,
        ),
      if (isEnabled('events'))
        (
          StitchIcons.event,
          'Our Events',
          'Jatra shows & customized community events',
          '/events',
          AppColors.brown,
        ),
      if (isEnabled('quiz'))
        (
          StitchIcons.quiz,
          'Daily Quiz',
          '100% free daily quiz & leaderboard',
          '/quiz',
          AppColors.amber,
        ),
      if (isEnabled('greetings'))
        (
          StitchIcons.celebration,
          'Greeting Card Studio',
          'Create & share festival wishes',
          '/greeting-card',
          AppColors.amber,
        ),
      if (isEnabled('kalyanBima', defaultValue: false))
        (
          StitchIcons.verified_user,
          'Kalyan Bima Insurance',
          'Manage coverage & policy card',
          '/insurance',
          AppColors.crimson,
        ),
      if (isEnabled('subscriptions'))
        (
          Icons.workspace_premium_outlined,
          'Subscriptions & Plus',
          'Try a membership plan in demo mode',
          '/subscriptions',
          AppColors.amber,
        ),
      if (isEnabled('rewards'))
        (
          StitchIcons.emoji_events,
          'Rewards',
          'Wallet, daily streak and invite & refer',
          '/rewards',
          AppColors.amber,
        ),
      if (isEnabled('villages'))
        (
          Icons.place_outlined,
          'Village Directory',
          'Find villages across Odisha',
          '/villages',
          AppColors.brown,
        ),
    ];
    return Scaffold(
      appBar: DesignHeader(
        'Services',
        subtitle: AppLanguage.text(context, 'Rewards, events & artist tools'),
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
          ref.invalidate(homeSettingsProvider);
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
            if (homeSettings['streakEnabled'] != false &&
                isEnabled('rewards')) ...[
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
                        Builder(
                          builder: (_) {
                            final dayNum = i + 1; // 1=Mon..7=Sun
                            final isToday = dayNum == todayWeekday;
                            final isChecked = checkedDays.contains(dayNum);
                            return Expanded(
                              child: Column(
                                children: [
                                  AnimatedContainer(
                                    duration: const Duration(milliseconds: 180),
                                    width: 28,
                                    height: 28,
                                    alignment: Alignment.center,
                                    decoration: BoxDecoration(
                                      shape: BoxShape.circle,
                                      color: isChecked
                                          ? AppColors.success
                                          : isToday
                                          ? AppColors.amber
                                          : null,
                                      border: !isChecked && !isToday
                                          ? Border.all(
                                              color: AppColors.amber.withValues(
                                                alpha: .4,
                                              ),
                                            )
                                          : null,
                                    ),
                                    child: isChecked
                                        ? const Icon(
                                            StitchIcons.check,
                                            size: 16,
                                            color: AppColors.ink,
                                          )
                                        : isToday
                                        ? const Icon(
                                            StitchIcons.star,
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
                                      color: isToday
                                          ? AppColors.amber
                                          : Colors.white.withValues(alpha: .8),
                                      fontWeight: isToday
                                          ? FontWeight.w800
                                          : FontWeight.w500,
                                    ),
                                  ),
                                ],
                              ),
                            );
                          },
                        ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton(
                      style: FilledButton.styleFrom(
                        backgroundColor: AppColors.amber,
                        foregroundColor: Colors.white,
                        disabledBackgroundColor: Colors.white.withValues(
                          alpha: 0.20,
                        ),
                        disabledForegroundColor: Colors.white,
                        minimumSize: const Size(0, 40),
                        padding: const EdgeInsets.symmetric(vertical: 10),
                        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                        shape: const StadiumBorder(),
                        textStyle: t.labelMedium?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      onPressed:
                          _claiming ||
                              data?.checkedInToday == true ||
                              data?.streakEnabled == false
                          ? null
                          : streak?.hasError == true
                          ? () => ref.invalidate(streakProvider)
                          : _claim,
                      child: Text(
                        auth.user == null
                            ? 'Sign in to claim points'
                            : streak?.hasError == true
                            ? 'Retry rewards'
                            : data?.streakEnabled == false
                            ? 'Daily check-in is paused'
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
            const SizedBox(height: 22),
            ],
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 4),
              child: Text(
                'COMMUNITY & ARTIST TOOLS',
                style: t.labelSmall?.copyWith(
                  color: AppColors.muted,
                  letterSpacing: 0.8,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
            const SizedBox(height: 12),
            GridView.builder(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 2,
                crossAxisSpacing: 12,
                mainAxisSpacing: 12,
                mainAxisExtent:
                    142 +
                    (MediaQuery.textScalerOf(context).scale(16) - 16).clamp(
                          0,
                          32,
                        ) *
                        4,
              ),
              itemCount: tools.length,
              itemBuilder: (context, i) {
                final tool = tools[i];
                final accent = tool.$5;
                return DesignCard(
                  padding: EdgeInsets.zero,
                  child: InkWell(
                    borderRadius: BorderRadius.circular(18),
                    onTap: () => context.push(
                      tool.$4 == '/rewards' && auth.user == null
                          ? '/login'
                          : tool.$4,
                    ),
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Container(
                                width: 42,
                                height: 42,
                                decoration: BoxDecoration(
                                  color: accent.withValues(alpha: 0.14),
                                  borderRadius: BorderRadius.circular(12),
                                ),
                                child: Icon(
                                  tool.$1,
                                  color: accent,
                                  size: 22,
                                  fill: i == 0 ? 1 : 0,
                                ),
                              ),
                              Icon(
                                StitchIcons.chevron_right,
                                size: 18,
                                color: AppColors.muted.withValues(alpha: 0.7),
                              ),
                            ],
                          ),
                          const Spacer(),
                          Text(
                            AppLanguage.text(context, tool.$2),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: t.titleMedium?.copyWith(
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            AppLanguage.text(context, tool.$3),
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: t.bodySmall?.copyWith(
                              color: AppColors.muted,
                              height: 1.25,
                            ),
                          ),
                        ],
                      ),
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
