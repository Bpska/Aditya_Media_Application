import 'dart:async';
import '../../providers/app_providers.dart';
import '../../providers/insurance_provider.dart';
import '../../core/config/env.dart';

import 'package:intl/intl.dart';

import '../../core/network/dio_client.dart';
import '../discover/discover_screens.dart';
import 'widgets/home_header.dart';
import '../../core/theme/stitch_icons.dart';

import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/theme/app_colors.dart';
import '../../providers/auth_controller.dart';
import '../../providers/feed_provider.dart';
import 'package:cached_network_image/cached_network_image.dart';
import '../../widgets/design_widgets.dart';

final homeSettingsProvider = FutureProvider<Map<String, dynamic>>((
  ref,
) async {
  final response = await ref
      .watch(dioClientProvider)
      .dio
      .get('/engagement/home');
  return DioClient.unwrap(response) as Map<String, dynamic>;
});

class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  late final AppLifecycleListener _lifecycle;

  @override
  void initState() {
    super.initState();
    _lifecycle = AppLifecycleListener(
      onResume: () {
        if (ModalRoute.isCurrentOf(context) == true) _refresh();
      },
    );
  }

  @override
  void dispose() {
    _lifecycle.dispose();
    super.dispose();
  }

  Future<void> _refresh() async {
    ref.invalidate(homeSettingsProvider);
    ref.invalidate(insurancePlansProvider);
    ref.invalidate(unreadNotificationsProvider);
    await ref.read(feedProvider.notifier).load();
  }

  @override
  Widget build(BuildContext context) {
    final settings = ref.watch(homeSettingsProvider).asData?.value ?? const {};
    final openAuditions = settings['openAuditions'] as int?;
    final heroTitle = settings['home.heroTitle'] as String?;
    final heroHeight = (settings['home.heroHeight'] as num? ?? 290).toDouble().clamp(220.0, 440.0);
    final heroImageUrl = Env.mediaUrl(settings['home.heroImageUrl'] as String?);
    final rawSlider = settings['home.heroImages'];
    final heroImages = <String>[
      if (rawSlider is List)
        for (final item in rawSlider)
          if (item is String && Env.mediaUrl(item) != null)
            Env.mediaUrl(item)!,
    ];
    if (heroImages.isEmpty && heroImageUrl != null) {
      heroImages.add(heroImageUrl);
    }
    final plans = ref.watch(insurancePlansProvider).value;
    final maxCover =
        plans?.fold<int>(
          0,
          (best, plan) => plan.coverAmount > best ? plan.coverAmount : best,
        ) ??
        0;
    final user = ref.watch(authControllerProvider).user;
    final unreadCount = ref.watch(unreadNotificationsProvider).asData?.value ?? 0;
    final feed = ref.watch(feedProvider);
    final t = Theme.of(context).textTheme;
    return Scaffold(
      appBar: HomeHeader(
        unreadCount: unreadCount,
        greeting: user?.name == null
            ? 'Welcome to Aditya Media'
            : 'Welcome, ${user!.name!.split(' ').first}',
        onSearchTap: () => context.push('/search'),
        onBellTap: () => context.push('/notifications'),
        onProfileTap: () => context.push('/profile'),
      ),
      body: RefreshIndicator(
        onRefresh: _refresh,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 96),
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(24),
              child: ConstrainedBox(
                constraints: BoxConstraints(minHeight: heroHeight),
                child: Stack(
                children: [
                  Positioned.fill(
                    child: _HeroImageSlider(images: heroImages),
                  ),
                  Positioned.fill(
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          colors: [
                            AppColors.brownDeep,
                            AppColors.brown.withValues(alpha: .85),
                            Colors.transparent,
                          ],
                        ),
                      ),
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text.rich(
                          heroTitle == null
                              ? const TextSpan(
                                  text: 'Welcome to\n',
                                  children: [
                                    TextSpan(
                                      text: 'Aditya Media',
                                      style: TextStyle(color: AppColors.amber),
                                    ),
                                  ],
                                )
                              : TextSpan(text: heroTitle),
                          style: t.displaySmall?.copyWith(color: Colors.white),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          settings['home.heroSubtitle'] as String? ??
                              'Dream. Act. Achieve.',
                          style: t.bodyMedium?.copyWith(
                            color: Colors.white.withValues(alpha: .85),
                          ),
                        ),
                        const SizedBox(height: 12),
                        DesignButton(
                          settings['home.heroActionLabel'] as String? ??
                              'Explore Opportunities',
                          height: 38,
                          icon: StitchIcons.arrow_forward,
                          onPressed: () => context.push('/opportunities'),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              ),
            ),
            const SizedBox(height: 16),
            if (unreadCount > 0) ...[
              InkWell(
                borderRadius: BorderRadius.circular(14),
                onTap: () => context.push('/notifications'),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                  decoration: BoxDecoration(
                    color: AppColors.amber.withValues(alpha: .12),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(
                      color: AppColors.amber.withValues(alpha: .45),
                    ),
                  ),
                  child: Row(
                    children: [
                      const Icon(
                        StitchIcons.notifications_outlined,
                        color: AppColors.brown,
                        size: 20,
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          '$unreadCount unread app ${unreadCount == 1 ? 'notification' : 'notifications'} — tap to view',
                          style: t.labelLarge?.copyWith(color: AppColors.brown),
                        ),
                      ),
                      const Icon(
                        StitchIcons.arrow_forward,
                        color: AppColors.brown,
                        size: 16,
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 12),
            ],
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [
                    AppColors.brownDeep,
                    AppColors.brown,
                  ],
                ),
                borderRadius: BorderRadius.circular(18),
                border: Border.all(
                  color: AppColors.amber.withValues(alpha: .55),
                ),
              ),
              child: Row(
                children: [
                  Container(
                    width: 44,
                    height: 44,
                    decoration: BoxDecoration(
                      color: AppColors.amber.withValues(alpha: .18),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Icon(
                      StitchIcons.star,
                      color: AppColors.amber,
                      size: 24,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'AUDITION HIGHLIGHT',
                          style: t.labelSmall?.copyWith(
                            color: AppColors.amber,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.8,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          settings['auditionsOpen'] == false
                              ? 'Auditions Closed'
                              : openAuditions == null
                              ? 'Acting Auditions'
                              : '$openAuditions Open ${openAuditions == 1 ? 'Audition' : 'Auditions'} Now',
                          style: t.titleMedium?.copyWith(color: Colors.white),
                        ),
                        Text(
                          settings['auditionsOpen'] == false
                              ? 'Check back when admin opens auditions'
                              : 'Fill & submit your audition form',
                          style: t.bodySmall?.copyWith(
                            color: Colors.white.withValues(alpha: .8),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  DesignButton(
                    'Apply',
                    height: 36,
                    onPressed: () => context.push('/opportunities'),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: _feature(
                    context,
                    StitchIcons.star,
                    'Acting Calls',
                    openAuditions == null
                        ? 'Explore auditions'
                        : '$openAuditions open ${openAuditions == 1 ? 'audition' : 'auditions'}',
                    '/opportunities',
                    AppColors.amber,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _feature(
                    context,
                    StitchIcons.verified_user,
                    'Kalyan Bima Insurance',
                    maxCover > 0
                        ? 'Up to ₹${NumberFormat.decimalPattern('en_IN').format(maxCover)}'
                        : 'View coverage and plans',
                    '/insurance',
                    AppColors.crimson,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                for (final item in [
                  (StitchIcons.newspaper, 'News', '/blogs', AppColors.crimson),
                  (
                    StitchIcons.wb_sunny,
                    'Rasi Phal',
                    '/astrology',
                    AppColors.amber,
                  ),
                  (StitchIcons.event, 'Calendar', '/events', AppColors.brown),
                  (StitchIcons.person, 'Profile', '/profile', AppColors.brown),
                ]) ...[
                  if (item.$2 != 'News') const SizedBox(width: 8),
                  Expanded(
                    child: DesignCard(
                      padding: const EdgeInsets.symmetric(
                        vertical: 12,
                        horizontal: 4,
                      ),
                      onTap: () => context.push(item.$3),
                      child: Column(
                        children: [
                          Icon(item.$1, size: 22, color: item.$4),
                          const SizedBox(height: 6),
                          Text(item.$2, style: t.labelSmall),
                        ],
                      ),
                    ),
                  ),
                ],
              ],
            ),
            const SizedBox(height: 16),
            SectionHeading('Community', action: 'See All', onTap: () => context.go('/shorts')),
            const SizedBox(height: 12),
            if (feed.items.isNotEmpty)
              SizedBox(height: 210, child: ListView.separated(
                scrollDirection: Axis.horizontal, itemCount: feed.items.length.clamp(0, 6),
                separatorBuilder: (_, _) => const SizedBox(width: 12),
                itemBuilder: (context, index) {
                  final story = feed.items[index];
                  return SizedBox(width: 230, child: DesignCard(
                    onTap: () => context.push('/article/${Uri.encodeComponent(story.slug)}', extra: story),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      if (story.coverUrl != null)
                        ClipRRect(borderRadius: BorderRadius.circular(14), child: CachedNetworkImage(
                          imageUrl: story.coverUrl!, width: double.infinity, height: 90, memCacheWidth: 600,
                          fit: BoxFit.cover, errorWidget: (_, _, _) => const SizedBox(height: 90, child: Icon(Icons.image_outlined))))
                      else const SizedBox(height: 70, child: Icon(Icons.forum_outlined, size: 36)),
                      const SizedBox(height: 10),
                      Text(story.title, style: t.titleSmall, maxLines: 2, overflow: TextOverflow.ellipsis),
                      const Spacer(),
                      Text(story.authorName ?? 'Aditya Editorial', style: t.bodySmall, maxLines: 1),
                    ]),
                  ));
                },
              ))
            else if (feed.isLoading) const LinearProgressIndicator()
            else DesignCard(child: Text(feed.error ?? 'New stories will appear here when published.')),
            const SizedBox(height: 16),
            SectionHeading(
              'Latest News',
              action: 'View All',
              onTap: () => context.push('/blogs'),
            ),
            const SizedBox(height: 12),
            if (feed.items.isNotEmpty)
              DesignCard(
                padding: const EdgeInsets.all(12),
                onTap: () => context.push(
                  '/article/${Uri.encodeComponent(feed.items.first.slug)}',
                  extra: feed.items.first,
                ),
                child: Row(
                  children: [
                    if (feed.items.first.coverUrl != null)
                      ClipRRect(
                        borderRadius: BorderRadius.circular(16),
                        child: Image.network(
                          feed.items.first.coverUrl!,
                          width: 96,
                          height: 80,
                          fit: BoxFit.cover,
                          errorBuilder: (_, _, _) => const DesignImage(
                            'home_modern_bento',
                            5,
                            width: 96,
                            height: 80,
                          ),
                        ),
                      )
                    else
                      const DesignImage(
                        'home_modern_bento',
                        5,
                        width: 96,
                        height: 80,
                      ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            feed.items.first.title,
                            style: t.titleMedium,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                          ),
                          const SizedBox(height: 4),
                          Text(
                            feed.items.first.categoryLabel ?? 'Latest News',
                            style: t.bodySmall,
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              )
            else DesignCard(
              onTap: () => context.push('/blogs'),
              child: const Text('Explore news and stories from our editorial team.'),
            ),
          ],
        ),
      ),
    );
  }

  Widget _feature(
    BuildContext context,
    IconData icon,
    String title,
    String subtitle,
    String route,
    Color color,
  ) => DesignCard(
    onTap: () => context.push(route),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Icon(icon, color: color, size: 26, fill: 1),
            const Spacer(),
            Icon(
              StitchIcons.arrow_forward,
              size: 18,
              color: Theme.of(context).colorScheme.onSurfaceVariant,
            ),
          ],
        ),
        const SizedBox(height: 12),
        Text(title, style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 2),
        Text(subtitle, style: Theme.of(context).textTheme.bodySmall),
      ],
    ),
  );
}

class _HeroImageSlider extends StatefulWidget {
  const _HeroImageSlider({required this.images});
  final List<String> images;

  @override
  State<_HeroImageSlider> createState() => _HeroImageSliderState();
}

class _HeroImageSliderState extends State<_HeroImageSlider> {
  final PageController _controller = PageController();
  Timer? _timer;
  int _index = 0;

  @override
  void initState() {
    super.initState();
    _syncTimer();
  }

  @override
  void didUpdateWidget(covariant _HeroImageSlider oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.images.length != widget.images.length) {
      _index = 0;
      _syncTimer();
    }
  }

  void _syncTimer() {
    _timer?.cancel();
    if (widget.images.length < 2) return;
    _timer = Timer.periodic(const Duration(seconds: 4), (_) {
      if (!mounted || !_controller.hasClients || widget.images.isEmpty) return;
      final next = (_index + 1) % widget.images.length;
      _controller.animateToPage(
        next,
        duration: const Duration(milliseconds: 500),
        curve: Curves.easeOutCubic,
      );
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (widget.images.isEmpty) {
      return const DesignImage('home_modern_bento', 1, radius: 0);
    }
    if (widget.images.length == 1) {
      return CachedNetworkImage(
        imageUrl: widget.images.first,
        fit: BoxFit.cover,
        errorWidget: (_, _, _) =>
            const DesignImage('home_modern_bento', 1, radius: 0),
      );
    }
    return Stack(
      fit: StackFit.expand,
      children: [
        PageView.builder(
          controller: _controller,
          itemCount: widget.images.length,
          onPageChanged: (i) => setState(() => _index = i),
          itemBuilder: (_, i) => CachedNetworkImage(
            imageUrl: widget.images[i],
            fit: BoxFit.cover,
            errorWidget: (_, _, _) =>
                const DesignImage('home_modern_bento', 1, radius: 0),
          ),
        ),
        Positioned(
          right: 14,
          bottom: 14,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              for (int i = 0; i < widget.images.length; i++)
                AnimatedContainer(
                  duration: const Duration(milliseconds: 220),
                  margin: const EdgeInsets.only(left: 4),
                  width: i == _index ? 16 : 6,
                  height: 6,
                  decoration: BoxDecoration(
                    color: i == _index
                        ? AppColors.amber
                        : Colors.white.withValues(alpha: 0.55),
                    borderRadius: BorderRadius.circular(99),
                  ),
                ),
            ],
          ),
        ),
      ],
    );
  }
}
