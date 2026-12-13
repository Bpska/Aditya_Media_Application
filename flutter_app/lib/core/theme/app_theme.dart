import 'package:cupertino_ui/cupertino_ui.dart' show CupertinoPageTransitionsBuilder;
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';

import 'app_colors.dart';
import 'app_spacing.dart';
import 'app_typography.dart';

/// Light + dark themes built ONLY from tokens in app_colors/app_spacing/app_typography.
class AppTheme {
  AppTheme._();

  static ThemeData get light {
    const scheme = ColorScheme(
      brightness: Brightness.light,
      primary: AppColors.brown,
      onPrimary: AppColors.n0,
      secondary: AppColors.amber,
      onSecondary: AppColors.ink,
      tertiary: AppColors.brownDeep,
      onTertiary: AppColors.n0,
      error: AppColors.error,
      onError: AppColors.n0,
      surface: AppColors.n50,
      onSurface: AppColors.n900,
      surfaceContainerLow: AppColors.card,
      surfaceContainerHighest: AppColors.lightSurfaceAlt,
      outline: AppColors.outline,
    );
    return _base(scheme, AppColors.lightBg, AppColors.n500);
  }

  static ThemeData get dark {
    const scheme = ColorScheme(
      brightness: Brightness.dark,
      primary: AppColors.brownBright,
      onPrimary: AppColors.n0,
      secondary: AppColors.amber,
      onSecondary: AppColors.ink,
      tertiary: AppColors.brownBright,
      onTertiary: AppColors.n0,
      error: AppColors.error,
      onError: AppColors.n0,
      surface: AppColors.darkSurface,
      onSurface: AppColors.n50,
      surfaceContainerLow: AppColors.darkSurface,
      surfaceContainerHighest: AppColors.darkSurfaceAlt,
      outline: AppColors.n700,
    );
    return _base(scheme, AppColors.darkBg, AppColors.n300);
  }

  static ThemeData _base(ColorScheme scheme, Color scaffoldBg, Color muted) {
    final textTheme = AppTypography.textTheme(scheme.onSurface, muted);
    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: scaffoldBg,
      // Android 16 (API 36): predictive back is on by default. This transition
      // follows the user's back swipe smoothly instead of a sudden pop.
      pageTransitionsTheme: const PageTransitionsTheme(
        builders: {
          TargetPlatform.android: CupertinoPageTransitionsBuilder(),
        },
      ),
      textTheme: textTheme,
      textSelectionTheme: TextSelectionThemeData(
        cursorColor: scheme.secondary,
        selectionColor: scheme.secondary.withValues(alpha: 0.28),
        selectionHandleColor: scheme.secondary,
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: scheme.brightness == Brightness.light
            ? AppColors.lightSkyNav
            : AppColors.darkSkyNav,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        centerTitle: false,
        titleTextStyle: textTheme.titleLarge,
        foregroundColor: scheme.onSurface,
        systemOverlayStyle: SystemUiOverlayStyle(
          statusBarColor: Colors.transparent,
          systemNavigationBarColor: Colors.transparent,
          statusBarIconBrightness: scheme.brightness == Brightness.light
              ? Brightness.dark
              : Brightness.light,
          statusBarBrightness: scheme.brightness,
          systemNavigationBarIconBrightness:
              scheme.brightness == Brightness.light
              ? Brightness.dark
              : Brightness.light,
        ),
      ),
      cardTheme: CardThemeData(
        color: scheme.brightness == Brightness.light
            ? AppColors.card
            : scheme.surface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppSpacing.rLg),
          side: BorderSide(color: scheme.outline.withValues(alpha: 0.5)),
        ),
        margin: EdgeInsets.zero,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        isDense: true,
        fillColor: scheme.brightness == Brightness.light
            ? AppColors.card
            : scheme.surfaceContainerHighest,
        hintStyle: textTheme.bodyMedium?.copyWith(color: muted),
        labelStyle: textTheme.bodyMedium?.copyWith(color: muted),
        prefixStyle: textTheme.bodyLarge?.copyWith(
          color: scheme.onSurface,
          fontWeight: FontWeight.w600,
        ),
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 12,
          vertical: 10,
        ),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide.none,
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide(color: scheme.outline),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: AppColors.amber),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: AppColors.brown,
          foregroundColor: Colors.white,
          minimumSize: const Size(0, 48),
          elevation: 2,
          shadowColor: AppColors.brown.withValues(alpha: 0.26),
          side: BorderSide(
            color: Colors.white.withValues(alpha: 0.35),
            width: 1,
          ),
          shape: const StadiumBorder(),
          textStyle: textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w700),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          backgroundColor: scheme.brightness == Brightness.light
              ? Colors.white.withValues(alpha: 0.78)
              : AppColors.darkSurface.withValues(alpha: 0.78),
          foregroundColor: scheme.onSurface,
          minimumSize: const Size(0, 46),
          side: BorderSide(
            color: scheme.brightness == Brightness.light
                ? AppColors.lightSkyBorder
                : Colors.white.withValues(alpha: 0.22),
            width: 1.1,
          ),
          shape: const StadiumBorder(),
          textStyle: textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w600),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: scheme.surface,
        indicatorColor: scheme.primary.withValues(alpha: 0.14),
        labelTextStyle: WidgetStatePropertyAll(textTheme.bodySmall),
        elevation: 0,
        height: 66,
      ),
      dividerTheme: DividerThemeData(
        color: scheme.outline.withValues(alpha: 0.4),
        thickness: 1,
      ),
    );
  }
}
