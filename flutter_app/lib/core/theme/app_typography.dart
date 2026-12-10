import 'package:material_ui/material_ui.dart';

class AppTypography {
  AppTypography._();
  static TextTheme textTheme(Color onSurface, Color muted) {
    TextStyle heading(double size, double height, FontWeight weight) =>
        TextStyle(
          fontFamily: 'Sora',
          fontFamilyFallback: const ['Noto Sans Oriya'],
          fontSize: size,
          height: height / size,
          fontWeight: weight,
          letterSpacing: size == 26
              ? -0.25
              : size >= 22
              ? -0.2
              : size == 18
              ? -0.1
              : size == 11
              ? 0.2
              : size == 13
              ? 0.1
              : 0,
          leadingDistribution: TextLeadingDistribution.even,
          color: onSurface,
        );
    TextStyle body(double size, double height, Color color) => TextStyle(
      fontFamily: 'Noto Sans',
      fontFamilyFallback: const ['Noto Sans Oriya'],
      fontSize: size,
      height: height / size,
      letterSpacing: size == 12 ? 0.1 : 0,
      fontWeight: FontWeight.w400,
      leadingDistribution: TextLeadingDistribution.even,
      color: color,
    );
    return TextTheme(
      displaySmall: heading(26, 32, FontWeight.w700),
      headlineMedium: heading(22, 28, FontWeight.w700),
      headlineSmall: heading(18, 24, FontWeight.w700),
      titleLarge: heading(18, 24, FontWeight.w700),
      titleMedium: heading(15, 20, FontWeight.w600),
      titleSmall: heading(13, 18, FontWeight.w600),
      bodyLarge: body(16, 24, onSurface),
      bodyMedium: body(14, 20, onSurface),
      bodySmall: body(12, 16, muted),
      labelLarge: heading(13, 18, FontWeight.w600),
      labelMedium: heading(12, 16, FontWeight.w600),
      labelSmall: heading(11, 14, FontWeight.w600),
    );
  }
}
