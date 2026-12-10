import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../providers/app_providers.dart';
import '../../../providers/auth_controller.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/theme/stitch_icons.dart';
import '../../../widgets/design_widgets.dart';

class HomeHeader extends ConsumerWidget implements PreferredSizeWidget {
  const HomeHeader({
    super.key,
    this.unreadCount = 0,
    this.onSearchTap,
    this.onBellTap,
    this.onProfileTap,
    this.greeting = 'Welcome to Aditya Media',
  });

  final int unreadCount;
  final VoidCallback? onSearchTap, onBellTap, onProfileTap;
  final String greeting;

  @override
  Size get preferredSize => const Size.fromHeight(57);

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final language = ref.watch(languageProvider);
    Future<void> changeTheme() async {
      final dark = Theme.of(context).brightness != Brightness.dark;
      try {
        if (ref.read(authControllerProvider).user != null) {
          await ref.read(authControllerProvider.notifier).updatePreferences(darkThemeEnabled: dark);
        } else {
          await ref.read(guestThemeProvider.notifier).setDark(dark);
        }
      } catch (_) {
        if (context.mounted) { ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Could not save appearance. Please retry.'))); }
      }
    }
    final t = Theme.of(context).textTheme;
    Widget action(String label, Widget icon, VoidCallback? onTap) =>
        DecoratedBox(
          decoration: designHeaderPill(context),
          child: IconButton(
            constraints: const BoxConstraints.tightFor(width: 44, height: 44),
            padding: EdgeInsets.zero,
            tooltip: label,
            onPressed: onTap,
            icon: icon,
          ),
        );

    return Material(
      color: Theme.of(context).scaffoldBackgroundColor,
      child: SafeArea(
        bottom: false,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
          child: Row(
            children: [
              Expanded(
                child: InkWell(
                  onTap: onProfileTap,
                  borderRadius: BorderRadius.circular(28),
                  child: Ink(
                    height: 49,
                    padding: const EdgeInsets.symmetric(horizontal: 8),
                    decoration: designHeaderPill(context),
                    child: Row(
                      children: [
                        Container(
                          width: 35,
                          height: 35,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: AppColors.brown,
                            border: Border.all(
                              color: AppColors.amber,
                              width: 2,
                            ),
                          ),
                          child: const DesignImage(
                            'home_modern_bento',
                            0,
                            radius: 99,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Text(
                                'Aditya Media',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: t.titleSmall?.copyWith(
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              Text(
                                greeting,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: t.bodySmall?.copyWith(fontSize: 11),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 6),
              DecoratedBox(
                decoration: designHeaderPill(context),
                child: PopupMenuButton<String>(
                  tooltip: 'Change language',
                  initialValue: language,
                  padding: EdgeInsets.zero,
                  onSelected: (code) async {
                    try { await ref.read(languageProvider.notifier).setLanguage(code); }
                    catch (_) { if (context.mounted) { ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('Could not save language. Please retry.'))); } }
                  },
                  itemBuilder: (_) => [
                    for (final item in [('od', 'ଓଡ଼ିଆ'), ('en', 'English'), ('hi', 'हिन्दी')])
                      CheckedPopupMenuItem(value: item.$1, checked: language == item.$1, child: Text(item.$2)),
                  ],
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.translate_rounded, size: 18),
                        const SizedBox(width: 4),
                        Text(
                          language == 'od' ? 'ଓଡ଼ିଆ' : language.toUpperCase(),
                          style: t.labelSmall?.copyWith(fontWeight: FontWeight.w700),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 6),
              action(
                'Toggle dark mode',
                Icon(Theme.of(context).brightness == Brightness.dark
                  ? Icons.light_mode_outlined : Icons.dark_mode_outlined, size: 20),
                changeTheme,
              ),
              const SizedBox(width: 6),
              action(
                'Search',
                const Icon(StitchIcons.search, size: 22),
                onSearchTap,
              ),
              const SizedBox(width: 2),
              action(
                'Notifications',
                Badge.count(
                  count: unreadCount,
                  isLabelVisible: unreadCount > 0,
                  child: const Icon(
                    StitchIcons.notifications_outlined,
                    size: 22,
                  ),
                ),
                onBellTap,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
