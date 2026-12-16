import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter/services.dart';

import '../../core/config/app_language.dart';
import '../../core/responsive/responsive.dart';
import '../../core/theme/app_colors.dart';
import '../../widgets/liquid_glass.dart';

class AppShell extends StatelessWidget {
  const AppShell({super.key, required this.child});
  final Widget child;
  static const _tabs = ['/home', '/shorts', '/astrology', '/services'];
  static const _items = [
    (Icons.home_outlined, Icons.home_outlined, 'Home'),
    (Icons.forum_outlined, Icons.forum_outlined, 'Community'),
    (Icons.wb_sunny_outlined, Icons.wb_sunny_outlined, 'Rasi'),
    (Icons.grid_view_outlined, Icons.grid_view_outlined, 'Services'),
  ];

  @override
  Widget build(BuildContext context) {
    final location = GoRouterState.of(context).uri.path;
    final index = location.startsWith('/shorts')
        ? 1
        : location == '/astrology'
        ? 2
        : location == '/home'
        ? 0
        : location == '/blogs'
        ? 1
        : 3;

    void go(int i) {
      if (location == _tabs[i]) return;
      HapticFeedback.selectionClick();
      context.go(_tabs[i]);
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
                  for (final item in _items)
                    NavigationRailDestination(
                      icon: Icon(item.$1),
                      selectedIcon: Icon(item.$2),
                      label: Text(AppLanguage.text(context, item.$3)),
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
    final alignmentX = -1.0 + (2.0 * index / (_items.length - 1));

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
                    final tabWidth = constraints.maxWidth / _items.length;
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
                            for (int i = 0; i < _items.length; i++)
                              Expanded(
                                child: Semantics(
                                  selected: i == index,
                                  button: true,
                                  label: AppLanguage.text(
                                    context,
                                    _items[i].$3,
                                  ),
                                  child: GestureDetector(
                                    behavior: HitTestBehavior.opaque,
                                    onTap: () => go(i),
                                    child: Column(
                                      mainAxisAlignment:
                                          MainAxisAlignment.center,
                                      children: [
                                        Icon(
                                          i == index
                                              ? _items[i].$2
                                              : _items[i].$1,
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
                                            _items[i].$3,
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
