import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'core/theme/app_theme.dart';
import 'core/router/app_router.dart';
import 'core/config/app_language.dart';
import 'providers/app_providers.dart';
import 'providers/auth_controller.dart';

class AdityaMediaApp extends ConsumerWidget {
  const AdityaMediaApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(routerProvider);
    final lang = ref.watch(languageProvider);
    final dark =
        ref.watch(
          authControllerProvider.select((auth) => auth.user?.darkThemeEnabled),
        ) ??
        ref.watch(guestThemeProvider);
    return MaterialApp.router(
      title: 'Aditya Media',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light,
      darkTheme: AppTheme.dark,
      themeMode: dark == true ? ThemeMode.dark : ThemeMode.light,
      themeAnimationDuration: const Duration(milliseconds: 220),
      themeAnimationCurve: Curves.easeOutCubic,
      routerConfig: router,
      // Respect the user's font-size setting (accessibility) but cap extreme
      // values so layouts never break on any device.
      builder: (context, child) {
        final mq = MediaQuery.of(context);
        return MediaQuery(
          data: mq.copyWith(
            textScaler: mq.textScaler.clamp(
              minScaleFactor: 0.85,
              maxScaleFactor: 1.5,
            ),
          ),
          child: AppLanguage(code: lang, child: child!),
        );
      },
    );
  }
}
