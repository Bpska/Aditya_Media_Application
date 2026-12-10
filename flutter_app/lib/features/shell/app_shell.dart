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
    (Icons.home_outlined, Icons.home_rounded, 'Home'),
    (Icons.forum_outlined, Icons.forum_rounded, 'Community'),
    (Icons.wb_sunny_outlined, Icons.wb_sunny_rounded, 'Rasi'),
    (Icons.grid_view_outlined, Icons.grid_view_rounded, 'Services'),
  ];
  @override
  Widget build(BuildContext context) {
    final location = GoRouterState.of(context).uri.path;
    final index = location.startsWith('/shorts') ? 1
        : location == '/astrology' ? 2
        : location == '/home' ? 0 : location == '/blogs' ? 1 : 3;
    void go(int i) {
      if (location == _tabs[i]) return;
      HapticFeedback.selectionClick();
      context.go(_tabs[i]);
    }
    final theme = Theme.of(context);
    if (!context.isCompact) {
      return Scaffold(body: Row(children: [
        SafeArea(child: NavigationRail(
          selectedIndex: index, onDestinationSelected: go,
          labelType: NavigationRailLabelType.all,
          destinations: [for (final item in _items) NavigationRailDestination(
            icon: Icon(item.$1), selectedIcon: Icon(item.$2),
            label: Text(AppLanguage.text(context, item.$3)),
          )],
        )),
        const VerticalDivider(width: 1), Expanded(child: child),
      ]));
    }
    final reduced = MediaQuery.disableAnimationsOf(context);
    final isDark = theme.brightness == Brightness.dark;
    return Scaffold(
      extendBody: true,
      body: AnimatedSwitcher(
        duration: Duration(milliseconds: reduced ? 0 : 220),
        switchInCurve: Curves.easeOutCubic,
        switchOutCurve: Curves.easeInCubic,
        transitionBuilder: (w, anim) => FadeTransition(opacity: anim, child: w),
        child: KeyedSubtree(key: ValueKey(location), child: child),
      ),
      bottomNavigationBar: SafeArea(
        top: false,
        minimum: const EdgeInsets.fromLTRB(16, 0, 16, 12),
        child: DecoratedBox(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(999),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: isDark ? 0.35 : 0.08),
                blurRadius: 20,
                offset: const Offset(0, 6),
              ),
            ],
          ),
          child: LiquidGlass(
            dark: isDark,
            borderRadius: BorderRadius.circular(999),
            padding: const EdgeInsets.symmetric(horizontal: 8),
            child: SizedBox(
              height: 68,
              child: Row(
                children: [
                  for (int i = 0; i < _items.length; i++)
                    Expanded(
                      child: Semantics(
                        selected: i == index,
                        button: true,
                        label: AppLanguage.text(context, _items[i].$3),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(999),
                          onTap: () => go(i),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              AnimatedContainer(
                                duration: Duration(
                                  milliseconds: reduced ? 0 : 220,
                                ),
                                curve: Curves.easeOutCubic,
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 18,
                                  vertical: 6,
                                ),
                                decoration: BoxDecoration(
                                  color: i == index
                                      ? AppColors.amber
                                      : Colors.transparent,
                                  borderRadius: BorderRadius.circular(999),
                                ),
                                child: Icon(
                                  i == index ? _items[i].$2 : _items[i].$1,
                                  size: 22,
                                  color: i == index
                                      ? AppColors.brownDeep
                                      : theme.colorScheme.onSurfaceVariant,
                                ),
                              ),
                              const SizedBox(height: 3),
                              Text(
                                AppLanguage.text(context, _items[i].$3),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: theme.textTheme.labelSmall?.copyWith(
                                  fontSize: 11,
                                  fontWeight: i == index
                                      ? FontWeight.w700
                                      : FontWeight.w500,
                                  color: i == index
                                      ? (isDark
                                            ? Colors.white
                                            : AppColors.brownDeep)
                                      : theme.colorScheme.onSurfaceVariant,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
