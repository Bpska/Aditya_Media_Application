import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/config/app_language.dart';
import '../../core/responsive/responsive.dart';
import '../../core/theme/app_colors.dart';
import '../../widgets/liquid_glass.dart';
import '../home/home_screen.dart' show homeSettingsProvider;

class AppShell extends ConsumerWidget {
  const AppShell({super.key, required this.child});
  final Widget child;
  static const _allTabs = [
    (route: '/home', key: 'home', icon: Icons.home_outlined, label: 'Home'),
    (
      route: '/shorts',
      key: 'community',
      icon: Icons.forum_outlined,
      label: 'Community',
    ),
    (
      route: '/astrology',
      key: 'rasi',
      icon: Icons.wb_sunny_outlined,
      label: 'Rasi',
    ),
    (
      route: '/services',
      key: 'services',
      icon: Icons.grid_view_outlined,
      label: 'Services',
    ),
  ];

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final settings = ref.watch(homeSettingsProvider).asData?.value ?? const {};
    if (settings['maintenance'] == true) {
      return Scaffold(
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(28),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 68,
                  height: 68,
                  decoration: BoxDecoration(
                    color: AppColors.brown.withValues(alpha: 0.12),
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(
                    Icons.build_circle_outlined,
                    size: 38,
                    color: AppColors.brown,
                  ),
                ),
                const SizedBox(height: 18),
                Text(
                  AppLanguage.text(context, 'Scheduled Maintenance'),
                  style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                    fontWeight: FontWeight.w800,
                  ),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 8),
                Text(
                  AppLanguage.text(
                    context,
                    'Aditya Media is currently undergoing maintenance. Please check back shortly.',
                  ),
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: AppColors.muted,
                  ),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 20),
                FilledButton.icon(
                  onPressed: () => ref.invalidate(homeSettingsProvider),
                  icon: const Icon(Icons.refresh_rounded, size: 18),
                  label: Text(AppLanguage.text(context, 'Retry')),
                ),
              ],
            ),
          ),
        ),
      );
    }

    final rawModules = settings['modules'];
    final modules = rawModules is Map
        ? rawModules.cast<String, dynamic>()
        : const <String, dynamic>{};
    final visibleTabs = _allTabs.where((tab) {
      if (tab.key == 'community') return modules['community'] != false;
      if (tab.key == 'rasi') return modules['rasi'] != false;
      return true;
    }).toList();

    final location = GoRouterState.of(context).uri.path;
    final matchedIndex = visibleTabs.indexWhere((tab) {
      if (tab.route == '/shorts') {
        return location.startsWith('/shorts') || location == '/blogs';
      }
      return location == tab.route;
    });
    final index = matchedIndex >= 0 ? matchedIndex : visibleTabs.length - 1;

    void go(int i) {
      final target = visibleTabs[i].route;
      if (location == target) return;
      HapticFeedback.selectionClick();
      context.go(target);
    }

    final theme = Theme.of(context);
    if (!context.isCompact) {
      return Scaffold(
        body: Row(
          children: [
            SafeArea(
              child: NavigationRail(
                selectedIndex: index,
                onDestinationSelected: go,
                labelType: NavigationRailLabelType.all,
                destinations: [
                  for (final item in visibleTabs)
                    NavigationRailDestination(
                      icon: Icon(item.icon),
                      selectedIcon: Icon(item.icon),
                      label: Text(AppLanguage.text(context, item.label)),
                    ),
                ],
              ),
            ),
            const VerticalDivider(width: 1),
            Expanded(child: child),
          ],
        ),
      );
    }

    final reduced = MediaQuery.disableAnimationsOf(context);
    final isDark = theme.brightness == Brightness.dark;
    final pillRadius = BorderRadius.circular(999);

    Future<void> handleBackPress() async {
      final router = GoRouter.of(context);
      if (router.canPop()) {
        router.pop();
        return;
      }
      if (location != '/home') {
        context.go('/home');
        return;
      }
      final shouldExit = await showDialog<bool>(
        context: context,
        builder: (dialogContext) => AlertDialog(
          title: Text(AppLanguage.text(context, 'Exit Aditya Media?')),
          content: Text(
            AppLanguage.text(context, 'Do you want to close the application?'),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(false),
              child: Text(AppLanguage.text(context, 'Cancel')),
            ),
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(true),
              child: Text(AppLanguage.text(context, 'Exit')),
            ),
          ],
        ),
      );
      if (shouldExit == true) {
        SystemNavigator.pop();
      }
    }

    // Reference-matched iOS 26 / HeyLane-style Liquid Glass Pill Dock:
    // - Outer stadium pill with translucent frosted glass refracting content underneath
    // - Full-height sliding glass bubble around the ENTIRE active tab (icon + label inside)
    // - Crisp white specular border on the active bubble, clean outline icons throughout
    final alignmentX = visibleTabs.length <= 1
        ? 0.0
        : -1.0 + (2.0 * index / (visibleTabs.length - 1));

    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (didPop) return;
        handleBackPress();
      },
      child: Scaffold(
        extendBody: false,
        body: TweenAnimationBuilder<double>(
          key: ValueKey(index),
          tween: Tween(begin: reduced ? 1 : 0, end: 1),
          duration: const Duration(milliseconds: 480),
          curve: Curves.easeInOutCubic,
          builder: (context, v, child) => Opacity(
            opacity: 0.86 + 0.14 * v,
            child: Transform.translate(
              offset: Offset(10 * (1 - v), 0),
              child: child,
            ),
          ),
          child: RepaintBoundary(child: child),
        ),
        bottomNavigationBar: SafeArea(
          top: false,
          minimum: const EdgeInsets.fromLTRB(14, 0, 14, 10),
          child: DecoratedBox(
            decoration: BoxDecoration(
              borderRadius: pillRadius,
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: isDark ? 0.36 : 0.14),
                  blurRadius: 26,
                  offset: const Offset(0, 10),
                ),
                BoxShadow(
                  color: AppColors.brown.withValues(
                    alpha: isDark ? 0.18 : 0.08,
                  ),
                  blurRadius: 10,
                  offset: const Offset(0, 2),
                ),
              ],
            ),
            child: LiquidGlass(
              borderRadius: pillRadius,
              dark: isDark,
              blur: false,
              tintOpacity: isDark ? 0.52 : 0.50,
              padding: const EdgeInsets.all(5),
              child: SizedBox(
                height: 58,
                child: LayoutBuilder(
                  builder: (context, constraints) {
                    final tabWidth = constraints.maxWidth / visibleTabs.length;
                    return Stack(
                      children: [
                        // Sliding full-tab glass bubble (encloses BOTH icon & label)
                        AnimatedAlign(
                          duration: Duration(milliseconds: reduced ? 0 : 480),
                          curve: Curves.easeInOutCubic,
                          alignment: Alignment(alignmentX, 0),
                          child: Container(
                            width: tabWidth,
                            height: 58,
                            decoration: BoxDecoration(
                              borderRadius: pillRadius,
                              gradient: LinearGradient(
                                begin: Alignment.topCenter,
                                end: Alignment.bottomCenter,
                                colors: isDark
                                    ? [
                                        Colors.white.withValues(alpha: 0.20),
                                        AppColors.amber.withValues(alpha: 0.14),
                                      ]
                                    : [
                                        Colors.white.withValues(alpha: 0.62),
                                        Colors.white.withValues(alpha: 0.30),
                                      ],
                              ),
                              border: Border.all(
                                color: Colors.white.withValues(
                                  alpha: isDark ? 0.48 : 0.90,
                                ),
                                width: 1.25,
                              ),
                              boxShadow: [
                                BoxShadow(
                                  color: Colors.black.withValues(
                                    alpha: isDark ? 0.18 : 0.06,
                                  ),
                                  blurRadius: 10,
                                  offset: const Offset(0, 2),
                                ),
                              ],
                            ),
                          ),
                        ),

                        // Foreground 4 tab targets (outline icon + label inside)
                        Row(
                          children: [
                            for (int i = 0; i < visibleTabs.length; i++)
                              Expanded(
                                child: Semantics(
                                  selected: i == index,
                                  button: true,
                                  label: AppLanguage.text(
                                    context,
                                    visibleTabs[i].label,
                                  ),
                                  child: GestureDetector(
                                    behavior: HitTestBehavior.opaque,
                                    onTap: () => go(i),
                                    child: Column(
                                      mainAxisAlignment:
                                          MainAxisAlignment.center,
                                      children: [
                                        Icon(
                                          visibleTabs[i].icon,
                                          size: 22,
                                          color: i == index
                                              ? (isDark
                                                    ? AppColors.amber
                                                    : AppColors.brown)
                                              : (isDark
                                                    ? Colors.white.withValues(
                                                        alpha: 0.78,
                                                      )
                                                    : const Color(0xFF2C3A4E)),
                                        ),
                                        const SizedBox(height: 3),
                                        Text(
                                          AppLanguage.text(
                                            context,
                                            visibleTabs[i].label,
                                          ),
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: theme.textTheme.labelSmall
                                              ?.copyWith(
                                                fontSize: 11.5,
                                                letterSpacing: 0.1,
                                                fontWeight: i == index
                                                    ? FontWeight.w700
                                                    : FontWeight.w500,
                                                color: i == index
                                                    ? (isDark
                                                          ? AppColors.amber
                                                          : AppColors.brown)
                                                    : (isDark
                                                          ? Colors.white
                                                                .withValues(
                                                                  alpha: 0.76,
                                                                )
                                                          : const Color(
                                                              0xFF334155,
                                                            )),
                                              ),
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                              ),
                          ],
                        ),
                      ],
                    );
                  },
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
