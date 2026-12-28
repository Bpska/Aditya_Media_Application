import 'dart:async';

import '../../providers/app_providers.dart';
import '../../providers/insurance_provider.dart';
import '../../core/config/app_language.dart';
import '../../core/config/env.dart';

import 'package:intl/intl.dart';
import 'package:flutter/rendering.dart' show ScrollDirection;

import '../../core/network/dio_client.dart';
import '../discover/discover_screens.dart';
import 'widgets/home_header.dart';
import '../../widgets/liquid_glass.dart';
import '../../core/theme/stitch_icons.dart';

import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/theme/app_colors.dart';
import '../../providers/auth_controller.dart';
import '../../providers/feed_provider.dart';

import 'package:cached_network_image/cached_network_image.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../widgets/design_widgets.dart';

final homeSettingsProvider = FutureProvider<Map<String, dynamic>>((ref) async {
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
    await Future.wait([
      ref.read(feedProvider.notifier).load(),
      ref
          .read(homeSettingsProvider.future)
          .then<void>((_) {}, onError: (Object _) {}),
    ]);
  }

  @override
  Widget build(BuildContext context) {
    final settings = ref.watch(homeSettingsProvider).asData?.value ?? const {};
    final rawModules = settings['modules'];
    final modules = rawModules is Map
        ? rawModules.cast<String, dynamic>()
        : const <String, dynamic>{};
    final rawHomeSec = settings['homeSections'];
    final homeSec = rawHomeSec is Map
        ? rawHomeSec.cast<String, dynamic>()
        : const <String, dynamic>{};
    final showKalyanBima = modules['kalyanBima'] == true;
    final showAuditions = modules['auditions'] != false;
    final showHealth = modules['health'] != false;
    final showEvents = modules['events'] != false;
    final showQuiz = modules['quiz'] != false;
    final showRasi = modules['rasi'] != false;
    final showRewards = modules['rewards'] != false;
    final showGreetings = modules['greetings'] != false;
    final showCommunity = modules['community'] != false;
    final showBlogs = modules['blogs'] != false;
    final showHeroSection = homeSec['showHero'] != false;
    final showQuickActionsSection = homeSec['showQuickActions'] != false;
    final showAuditionHighlightSection =
        showAuditions && homeSec['showAuditionHighlight'] != false;
    final showFeatureCardsSection = homeSec['showFeatureCards'] != false;
    final showQuickLinksSection = homeSec['showQuickLinks'] != false;
    final showGreetingBannerSection =
        showGreetings && homeSec['showGreetingBanner'] != false;
    final showReferBannerSection =
        showRewards && homeSec['showReferBanner'] != false;
    final showCommunityStripSection =
        showCommunity && homeSec['showCommunityStrip'] != false;
    final showLatestNewsSection =
        showBlogs && homeSec['showLatestNews'] != false;
    final announcement = (settings['announcement'] as String?)?.trim() ?? '';
    final announcementLink =
        (settings['announcementLink'] as String?)?.trim() ?? '';
    final heroActionLabel =
        (settings['home.heroActionLabel'] as String?)?.trim();
    final openAuditions = settings['openAuditions'] as int?;
    final configuredHeight = (settings['home.heroHeight'] as num?)?.toDouble();
    final heroHeight = configuredHeight == null
        ? 152.0
        : (configuredHeight >= 220 ? configuredHeight * .62 : configuredHeight)
              .clamp(115.0, 272.0);
    final heroImageUrl = Env.mediaUrl(settings['home.heroImageUrl'] as String?);
    final rawSlider = settings['home.heroImages'];
    final heroBanners = <({String image, String? link})>[
      if (rawSlider is List)
        for (final item in rawSlider)
          if (item is String && Env.mediaUrl(item) != null)
            (image: Env.mediaUrl(item)!, link: null)
          else if (item is Map &&
              item['image'] is String &&
              Env.mediaUrl(item['image'] as String) != null)
            (
              image: Env.mediaUrl(item['image'] as String)!,
              link: (item['link'] as String?)?.trim().isNotEmpty == true
                  ? (item['link'] as String).trim()
                  : null,
            ),
    ];
    if (heroBanners.isEmpty && heroImageUrl != null) {
      heroBanners.add((image: heroImageUrl, link: null));
    }
    final plans = ref.watch(insurancePlansProvider).value;
    final maxCover =
        plans?.fold<int>(
          0,
          (best, plan) => plan.coverAmount > best ? plan.coverAmount : best,
        ) ??
        0;
    final user = ref.watch(authControllerProvider).user;
    final unreadCount =
        ref.watch(unreadNotificationsProvider).asData?.value ?? 0;
    final feed = ref.watch(feedProvider);
    final t = Theme.of(context).textTheme;
    final extraTextHeight = (MediaQuery.textScalerOf(context).scale(16) - 16)
        .clamp(0, 24);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final hour = DateTime.now().hour;
    final baseGreeting = hour < 12
        ? AppLanguage.text(context, 'Good Morning')
        : (hour < 17
              ? AppLanguage.text(context, 'Good Afternoon')
              : AppLanguage.text(context, 'Good Evening'));
    final firstName = user?.name?.trim().split(' ').first;
    final greetingText = (firstName != null && firstName.isNotEmpty)
        ? '$baseGreeting, $firstName'
        : baseGreeting;

    return Scaffold(
      appBar: HomeHeader(
        unreadCount: unreadCount,
        greeting: greetingText,
        onBellTap: () async {
          await context.push('/notifications');
          if (mounted) {
            ref.invalidate(unreadNotificationsProvider);
            ref.invalidate(notificationsProvider);
          }
        },
        onProfileTap: () => context.push('/profile'),
      ),
      body: RefreshIndicator(
        onRefresh: _refresh,
        child: ListView(
          key: const PageStorageKey<String>('home_main_scroll'),
          physics: const AlwaysScrollableScrollPhysics(
            parent: BouncingScrollPhysics(),
          ),
          scrollCacheExtent: const ScrollCacheExtent.pixels(280),
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 108),
          children: [
            if (announcement.isNotEmpty) ...[
              DesignCard(
                color: isDark
                    ? const Color(0xFF1F2D4A)
                    : const Color(0xFFFFF7E6),
                padding: const EdgeInsets.symmetric(
                  horizontal: 14,
                  vertical: 11,
                ),
                onTap: announcementLink.isEmpty
                    ? null
                    : () async {
                        if (announcementLink.startsWith('http://') ||
                            announcementLink.startsWith('https://')) {
                          await launchUrl(
                            Uri.parse(announcementLink),
                            mode: LaunchMode.externalApplication,
                          );
                        } else if (announcementLink.startsWith('/') &&
                            context.mounted) {
                          context.push(announcementLink);
                        }
                      },
                child: Row(
                  children: [
                    const Icon(
                      Icons.campaign_outlined,
                      size: 20,
                      color: AppColors.amber,
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        announcement,
                        style: t.bodySmall?.copyWith(
                          fontWeight: FontWeight.w600,
                          color: isDark ? Colors.white : AppColors.ink,
                        ),
                      ),
                    ),
                    if (announcementLink.isNotEmpty)
                      const Icon(
                        StitchIcons.chevron_right,
                        size: 18,
                        color: AppColors.amber,
                      ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
            ],
            if (showHeroSection) ...[
            DecoratedBox(
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: AppColors.outline),
                boxShadow: [
                  BoxShadow(
                    color: AppColors.brown.withValues(alpha: 0.08),
                    blurRadius: 16,
                    offset: const Offset(0, 6),
                  ),
                ],
              ),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(20),
                child: SizedBox(
                  height: heroHeight + extraTextHeight * 3,
                  width: double.infinity,
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      RepaintBoundary(
                        child: _HeroImageSlider(
                          banners: heroBanners,
                          onBannerTap: (link) async {
                            if (link != null && link.isNotEmpty) {
                              if (link.startsWith('http://') ||
                                  link.startsWith('https://')) {
                                await launchUrl(
                                  Uri.parse(link),
                                  mode: LaunchMode.externalApplication,
                                );
                                return;
                              }
                              if (link.startsWith('/') && context.mounted) {
                                context.push(link);
                                return;
                              }
                            }
                            if (context.mounted) context.push('/opportunities');
                          },
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            const SizedBox(height: 14),
            ],
            if (showQuickActionsSection && (showRasi || showQuiz || showRewards)) ...[
            DesignCard(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
              child: Row(
                children: [
                  for (final (icon, label, route) in [
                    if (showRasi)
                      (Icons.wb_sunny_outlined, 'Rasi Phal', '/astrology'),
                    if (showQuiz)
                      (Icons.quiz_outlined, 'Daily Quiz', '/quiz'),
                    if (showRewards)
                      (Icons.redeem_rounded, 'Rewards', '/rewards'),
                  ])
                    Expanded(
                      child: TextButton(
                        onPressed: () => context.push(route),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(icon, size: 23),
                            const SizedBox(height: 5),
                            Text(
                              AppLanguage.text(context, label),
                              textAlign: TextAlign.center,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ],
                        ),
                      ),
                    ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            ],
            // Glossy glassmorphic Audition Highlight Card
            if (showAuditionHighlightSection) ...[
            DecoratedBox(
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(20),
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: isDark
                      ? [const Color(0xFF142A57), const Color(0xFF1B3B7A)]
                      : [const Color(0xFFEBF5FF), const Color(0xFFD9EEFF)],
                ),
                boxShadow: [
                  BoxShadow(
                    color: AppColors.brown.withValues(
                      alpha: isDark ? 0.28 : 0.10,
                    ),
                    blurRadius: 18,
                    offset: const Offset(0, 6),
                  ),
                ],
              ),
              child: LiquidGlass(
                borderRadius: BorderRadius.circular(20),
                dark: isDark,
                blur: false,
                tintOpacity: isDark ? 0.36 : 0.45,
                padding: const EdgeInsets.all(14),
                child: Row(
                  children: [
                    Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        color: isDark
                            ? AppColors.amber.withValues(alpha: 0.18)
                            : Colors.white,
                        borderRadius: BorderRadius.circular(13),
                        border: Border.all(
                          color: isDark
                              ? AppColors.amber.withValues(alpha: 0.4)
                              : AppColors.lightSkyBorder,
                        ),
                      ),
                      child: Icon(
                        Icons.movie_creation_outlined,
                        color: isDark ? AppColors.amber : AppColors.brown,
                        size: 22,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            AppLanguage.text(context, 'AUDITION HIGHLIGHT'),
                            style: t.labelSmall?.copyWith(
                              color: isDark ? AppColors.amber : AppColors.brown,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 0.7,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            settings['auditionsOpen'] == false
                                ? AppLanguage.text(context, 'Auditions Closed')
                                : (openAuditions == 1
                                      ? AppLanguage.text(
                                          context,
                                          '1 audition is available',
                                        )
                                      : (openAuditions == null
                                            ? AppLanguage.text(
                                                context,
                                                'Acting Auditions',
                                              )
                                            : '$openAuditions ${AppLanguage.text(context, 'auditions available')}')),
                            style: t.titleMedium?.copyWith(
                              fontWeight: FontWeight.w700,
                              color: isDark ? Colors.white : AppColors.ink,
                            ),
                          ),
                          Text(
                            settings['auditionsOpen'] == false
                                ? AppLanguage.text(
                                    context,
                                    'Check back when admin opens auditions',
                                  )
                                : AppLanguage.text(
                                    context,
                                    'Fill & submit your audition form',
                                  ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: t.bodySmall?.copyWith(
                              color: isDark
                                  ? Colors.white.withValues(alpha: 0.80)
                                  : AppColors.muted,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 8),
                    DesignButton(
                      (heroActionLabel != null && heroActionLabel.isNotEmpty)
                          ? heroActionLabel
                          : AppLanguage.text(context, 'Apply Now'),
                      compact: true,
                      height: 34,
                      onPressed: () => context.push('/opportunities'),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 12),
            ],
            // Symmetrical 2-card row controlled by Admin Department toggles
            if (showFeatureCardsSection &&
                (showAuditions || showKalyanBima || showHealth)) ...[
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (showAuditions)
                  Expanded(
                    child: _feature(
                      context,
                      Icons.movie_creation_outlined,
                      AppLanguage.text(context, 'Acting Calls'),
                      openAuditions == null
                          ? AppLanguage.text(context, 'Explore auditions')
                          : '$openAuditions ${AppLanguage.text(context, 'Auditions')}',
                      '/opportunities',
                      AppColors.brown,
                    ),
                  ),
                if (showAuditions && (showKalyanBima || showHealth))
                  const SizedBox(width: 12),
                if (showKalyanBima || showHealth)
                  Expanded(
                    child: showKalyanBima
                        ? _feature(
                            context,
                            StitchIcons.verified_user,
                            AppLanguage.text(context, 'Kalyan Bima Insurance'),
                            maxCover > 0
                                ? 'Up to ₹${NumberFormat.decimalPattern('en_IN').format(maxCover)}'
                                : AppLanguage.text(
                                    context,
                                    'View coverage and plans',
                                  ),
                            '/insurance',
                            AppColors.crimson,
                          )
                        : _feature(
                            context,
                            Icons.medical_services_outlined,
                            AppLanguage.text(context, 'Our Health'),
                            AppLanguage.text(context, 'Ama Sarira & Doctor'),
                            '/medical-consultancy',
                            AppColors.success,
                          ),
                  ),
              ],
            ),
            const SizedBox(height: 12),
            ],
            if (showQuickLinksSection) ...[
            Row(
              children: [
                for (final item in [
                  if (showBlogs)
                    (StitchIcons.newspaper, 'News', '/blogs', AppColors.crimson),
                  (
                    Icons.grid_view_outlined,
                    'Services',
                    '/services',
                    AppColors.brown,
                  ),
                  if (showEvents)
                    (StitchIcons.event, 'Our Events', '/events', AppColors.brown),
                  (StitchIcons.person, 'Profile', '/profile', AppColors.brown),
                ]) ...[
                  if (item.$3 != (showBlogs ? '/blogs' : '/services'))
                    const SizedBox(width: 8),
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
                          Text(
                            AppLanguage.text(context, item.$2),
                            style: t.labelSmall,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ],
            ),
            const SizedBox(height: 12),
            ],
            if (showGreetingBannerSection) ...[
            DesignCard(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
              onTap: () => context.push('/greeting-card'),
              child: Row(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: AppColors.amber.withValues(alpha: 0.16),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Icon(
                      StitchIcons.celebration,
                      color: AppColors.amber,
                      size: 22,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          AppLanguage.text(context, 'Greeting Card Studio'),
                          style: t.titleSmall?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          AppLanguage.text(
                            context,
                            'Create & share Rath Yatra and festival wishes',
                          ),
                          style: t.bodySmall?.copyWith(color: AppColors.muted),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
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
            const SizedBox(height: 10),
            ],
            if (showReferBannerSection) ...[
            DesignCard(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
              onTap: () => context.push(
                ref.read(authControllerProvider).user == null
                    ? '/login'
                    : '/rewards',
              ),
              child: Row(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: AppColors.success.withValues(alpha: 0.14),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Icon(
                      Icons.card_giftcard_outlined,
                      color: AppColors.success,
                      size: 22,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          AppLanguage.text(context, 'Refer & Earn'),
                          style: t.titleSmall?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          AppLanguage.text(
                            context,
                            'Invite friends and earn reward points',
                          ),
                          style: t.bodySmall?.copyWith(color: AppColors.muted),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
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
            const SizedBox(height: 16),
            ],
            if (showCommunityStripSection) ...[
            SectionHeading(
              AppLanguage.text(context, 'Community'),
              action: AppLanguage.text(context, 'See All'),
              onTap: () => context.go('/shorts'),
            ),
            const SizedBox(height: 12),
            if (feed.items.isNotEmpty)
              SizedBox(
                height: 210 + extraTextHeight * 5,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: feed.items.length.clamp(0, 6),
                  separatorBuilder: (_, _) => const SizedBox(width: 12),
                  itemBuilder: (context, index) {
                    final story = feed.items[index];
                    return SizedBox(
                      width: 230,
                      child: DesignCard(
                        onTap: () => context.push(
                          '/article/${Uri.encodeComponent(story.slug)}',
                          extra: story,
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            if (story.coverUrl != null)
                              ClipRRect(
                                borderRadius: BorderRadius.circular(14),
                                child: CachedNetworkImage(
                                  imageUrl: story.coverUrl!,
                                  width: double.infinity,
                                  height: 90,
                                  memCacheWidth: 600,
                                  fit: BoxFit.cover,
                                  errorWidget: (_, _, _) => const SizedBox(
                                    height: 90,
                                    child: Icon(Icons.image_outlined),
                                  ),
                                ),
                              )
                            else
                              const SizedBox(
                                height: 70,
                                child: Icon(Icons.forum_outlined, size: 36),
                              ),
                            const SizedBox(height: 10),
                            Text(
                              story.title,
                              style: t.titleSmall,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                            ),
                            const Spacer(),
                            Text(
                              story.authorName ?? 'Aditya Editorial',
                              style: t.bodySmall,
                              maxLines: 1,
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
              )
            else if (feed.isLoading)
              const LinearProgressIndicator()
            else
              DesignCard(
                child: Text(
                  feed.error ?? 'New stories will appear here when published.',
                ),
              ),
            const SizedBox(height: 16),
            ],
            if (showLatestNewsSection) ...[
            SectionHeading(
              AppLanguage.text(context, 'Latest News'),
              action: AppLanguage.text(context, 'View All'),
              onTap: () => context.push('/blogs'),
            ),
            const SizedBox(height: 12),
            if (feed.items.isNotEmpty) ...[
              DesignCard(
                padding: EdgeInsets.zero,
                onTap: () => context.push(
                  '/article/${Uri.encodeComponent(feed.items.first.slug)}',
                  extra: feed.items.first,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    ClipRRect(
                      borderRadius: const BorderRadius.vertical(
                        top: Radius.circular(18),
                      ),
                      child: AspectRatio(
                        aspectRatio: 16 / 9,
                        child: feed.items.first.coverUrl != null
                            ? CachedNetworkImage(
                                imageUrl: feed.items.first.coverUrl!,
                                memCacheWidth: 720,
                                fit: BoxFit.cover,
                                errorWidget: (_, _, _) => const DesignImage(
                                  'home_modern_bento',
                                  5,
                                  fit: BoxFit.cover,
                                ),
                              )
                            : const DesignImage(
                                'home_modern_bento',
                                5,
                                fit: BoxFit.cover,
                              ),
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 3,
                            ),
                            decoration: BoxDecoration(
                              color: AppColors.amber.withValues(alpha: 0.16),
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: Text(
                              feed.items.first.categoryLabel ?? 'Latest News',
                              style: t.labelSmall?.copyWith(
                                color: AppColors.brown,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                          const SizedBox(height: 8),
                          Text(
                            feed.items.first.title,
                            style: t.titleMedium?.copyWith(
                              fontWeight: FontWeight.w700,
                              height: 1.25,
                            ),
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                          ),
                          const SizedBox(height: 6),
                          Row(
                            children: [
                              Text(
                                AppLanguage.text(context, 'Read Story'),
                                style: t.labelSmall?.copyWith(
                                  color: AppColors.amber,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              const SizedBox(width: 4),
                              const Icon(
                                StitchIcons.chevron_right,
                                size: 15,
                                color: AppColors.amber,
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              for (final item in feed.items.skip(1).take(2)) ...[
                const SizedBox(height: 10),
                DesignCard(
                  padding: const EdgeInsets.all(10),
                  onTap: () => context.push(
                    '/article/${Uri.encodeComponent(item.slug)}',
                    extra: item,
                  ),
                  child: Row(
                    children: [
                      ClipRRect(
                        borderRadius: BorderRadius.circular(12),
                        child: item.coverUrl != null
                            ? CachedNetworkImage(
                                imageUrl: item.coverUrl!,
                                width: 76,
                                height: 64,
                                memCacheWidth: 240,
                                fit: BoxFit.cover,
                                errorWidget: (_, _, _) => const DesignImage(
                                  'home_modern_bento',
                                  5,
                                  width: 76,
                                  height: 64,
                                ),
                              )
                            : const DesignImage(
                                'home_modern_bento',
                                5,
                                width: 76,
                                height: 64,
                              ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              item.categoryLabel ?? 'News',
                              style: t.labelSmall?.copyWith(
                                color: AppColors.amber,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            const SizedBox(height: 3),
                            Text(
                              item.title,
                              style: t.titleSmall?.copyWith(
                                fontWeight: FontWeight.w600,
                                height: 1.25,
                              ),
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 6),
                      const Icon(
                        StitchIcons.chevron_right,
                        size: 18,
                        color: AppColors.muted,
                      ),
                    ],
                  ),
                ),
              ],
            ] else
              DesignCard(
                onTap: () => context.push('/blogs'),
                child: const Text(
                  'Explore news and stories from our editorial team.',
                ),
              ),
            ],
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
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Row(
          children: [
            Container(
              width: 36,
              height: 36,
              decoration: BoxDecoration(
                color: color.withValues(alpha: 0.14),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(icon, color: color, size: 20, fill: 1),
            ),
            const Spacer(),
            Icon(
              StitchIcons.arrow_forward,
              size: 18,
              color: Theme.of(context).colorScheme.onSurfaceVariant,
            ),
          ],
        ),
        const SizedBox(height: 12),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              title,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.titleMedium
                  ?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 3),
            Text(
              subtitle,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ],
        ),
      ],
    ),
  );
}

class _HeroImageSlider extends StatefulWidget {
  const _HeroImageSlider({required this.banners, required this.onBannerTap});
  final List<({String image, String? link})> banners;
  final Future<void> Function(String? link) onBannerTap;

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
    if (oldWidget.banners.length != widget.banners.length) {
      _index = 0;
      _syncTimer();
    }
  }

  void _syncTimer() {
    _timer?.cancel();
    if (widget.banners.length < 2) return;
    _timer = Timer.periodic(const Duration(milliseconds: 3500), (_) {
      if (!mounted || !_controller.hasClients || widget.banners.isEmpty) return;
      if (MediaQuery.disableAnimationsOf(context) ||
          !TickerMode.valuesOf(context).enabled ||
          _controller.position.isScrollingNotifier.value ||
          _controller.position.userScrollDirection != ScrollDirection.idle ||
          WidgetsBinding.instance.lifecycleState != AppLifecycleState.resumed) {
        return;
      }
      final next = (_index + 1) % widget.banners.length;
      _controller.animateToPage(
        next,
        duration: const Duration(milliseconds: 450),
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
    if (widget.banners.isEmpty) {
      return GestureDetector(
        onTap: () => widget.onBannerTap(null),
        child: const DesignImage('home_modern_bento', 1, radius: 0),
      );
    }
    if (widget.banners.length == 1) {
      final b = widget.banners.first;
      return GestureDetector(
        onTap: () => widget.onBannerTap(b.link),
        child: CachedNetworkImage(
          imageUrl: b.image,
          fit: BoxFit.cover,
          memCacheWidth: 1080,
          errorWidget: (_, _, _) =>
              const DesignImage('home_modern_bento', 1, radius: 0),
        ),
      );
    }
    return Stack(
      fit: StackFit.expand,
      children: [
        PageView.builder(
          controller: _controller,
          itemCount: widget.banners.length,
          onPageChanged: (i) => setState(() => _index = i),
          itemBuilder: (_, i) {
            final b = widget.banners[i];
            return GestureDetector(
              onTap: () => widget.onBannerTap(b.link),
              child: CachedNetworkImage(
                imageUrl: b.image,
                fit: BoxFit.cover,
                memCacheWidth: 1080,
                errorWidget: (_, _, _) =>
                    const DesignImage('home_modern_bento', 1, radius: 0),
              ),
            );
          },
        ),
        Positioned(
          left: 0,
          right: 0,
          bottom: 10,
          child: Center(
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
              decoration: BoxDecoration(
                color: Colors.black.withValues(alpha: 0.32),
                borderRadius: BorderRadius.circular(99),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  for (int i = 0; i < widget.banners.length; i++)
                    AnimatedContainer(
                      duration: const Duration(milliseconds: 220),
                      margin: const EdgeInsets.symmetric(horizontal: 2.5),
                      width: i == _index ? 16 : 6,
                      height: 6,
                      decoration: BoxDecoration(
                        color: i == _index
                            ? AppColors.amber
                            : Colors.white.withValues(alpha: 0.72),
                        borderRadius: BorderRadius.circular(99),
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }
}
