import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../providers/app_providers.dart';
import '../../../providers/auth_controller.dart';
import '../../../core/theme/stitch_icons.dart';
import '../../../widgets/design_widgets.dart';
import '../../../widgets/liquid_glass.dart';

/// Clean Home top bar containing ONLY:
/// Company Logo, "Aditya Media" title, time-based greeting + user name,
/// and the Notification bell icon.
class HomeHeader extends ConsumerWidget implements PreferredSizeWidget {
  const HomeHeader({
    super.key,
    this.unreadCount = 0,
    this.onBellTap,
    this.onProfileTap,
    this.greeting = 'Good Morning',
  });

  final int unreadCount;
  final VoidCallback? onBellTap, onProfileTap;
  final String greeting;

  Future<void> _toggleTheme(
    BuildContext context,
    WidgetRef ref,
    bool dark,
  ) async {
    try {
      if (ref.read(authControllerProvider).user == null) {
        await ref.read(guestThemeProvider.notifier).setDark(dark);
      } else {
        await ref
            .read(authControllerProvider.notifier)
            .updatePreferences(darkThemeEnabled: dark);
      }
    } catch (error) {
      if (context.mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text('$error')));
      }
    }
  }

  @override
  Size get preferredSize => const Size.fromHeight(70);

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = Theme.of(context).textTheme;
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;

    return Material(
      color: isDark ? AppColors.darkSkyNav : AppColors.lightSkyNav,
      child: Container(
        decoration: BoxDecoration(
          border: Border(
            bottom: BorderSide(
              color: isDark ? theme.dividerColor : AppColors.lightSkyBorder,
            ),
          ),
        ),
        child: SafeArea(
          bottom: false,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
            child: LiquidGlass(
              dark: isDark,
              blur: false,
              borderRadius: BorderRadius.circular(20),
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
              child: Row(
                children: [
                  Expanded(
                    child: InkWell(
                      onTap: onProfileTap,
                      borderRadius: BorderRadius.circular(14),
                      child: Row(
                        children: [
                          Container(
                            width: 40,
                            height: 40,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: Colors.white,
                              boxShadow: [
                                BoxShadow(
                                  color: AppColors.brown.withValues(
                                    alpha: 0.14,
                                  ),
                                  blurRadius: 8,
                                  offset: const Offset(0, 2),
                                ),
                              ],
                            ),
                            child: ClipOval(
                              child: Image.asset(
                                'assets/design/brand_logo.jpeg',
                                width: 40,
                                height: 40,
                                fit: BoxFit.cover,
                                cacheWidth: 120,
                              ),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Text.rich(
                                  TextSpan(
                                    children: [
                                      TextSpan(
                                        text: 'Aditya ',
                                        style: TextStyle(
                                          color: isDark
                                              ? Colors.white
                                              : AppColors.brown,
                                        ),
                                      ),
                                      const TextSpan(
                                        text: 'Media',
                                        style: TextStyle(
                                          color: AppColors.amber,
                                        ),
                                      ),
                                    ],
                                  ),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: t.titleMedium?.copyWith(
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                Text(
                                  greeting,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: t.bodySmall?.copyWith(fontSize: 11.5),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  DecoratedBox(
                    decoration: designHeaderPill(context),
                    child: IconButton(
                      constraints: const BoxConstraints.tightFor(
                        width: 42,
                        height: 42,
                      ),
                      padding: EdgeInsets.zero,
                      tooltip: 'Notifications',
                      onPressed: onBellTap,
                      icon: Badge.count(
                        count: unreadCount,
                        isLabelVisible: unreadCount > 0,
                        child: const Icon(
                          StitchIcons.notifications_outlined,
                          size: 21,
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
