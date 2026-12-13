import 'package:material_ui/material_ui.dart';

/// Single colour palette for Aditya Media — Paytm-inspired Royal Blue, Cyan,
/// Ice White, and Gold highlight matching the new circular brand emblem.
class AppColors {
  AppColors._();

  // Brand
  static const Color ink = Color(0xFF0B1A33); // deep navy ink
  static const Color brown = Color(0xFF002E9E); // Royal Blue — primary brand
  static const Color brownBright = Color(0xFF1A73FF); // bright blue (dark theme)
  static const Color brownDeep = Color(0xFF001B5E); // Deep Navy header/banner
  static const Color amber = Color(0xFF00BAF2); // Paytm Cyan — accent / CTA
  static const Color gold = Color(0xFFFFC107); // Highlight gold button/badge
  static const Color crimson = Color(0xFF0077E6); // Vibrant Blue accent
  static const Color card = Color(0xFFFFFFFF); // Crisp white cards
  static const Color outline = Color(0xFFDCE7F7); // Soft sky-blue border
  static const Color muted = Color(0xFF5B6B82); // Slate-blue secondary text

  // Neutral ramp
  static const Color n0 = Color(0xFFFFFFFF);
  static const Color n50 = Color(0xFFF7FAFF); // Ice White background
  static const Color n100 = Color(0xFFEAF2FF);
  static const Color n200 = Color(0xFFDCE7F7);
  static const Color n300 = Color(0xFFB5C7E3);
  static const Color n500 = Color(0xFF5B6B82);
  static const Color n700 = Color(0xFF1E3154);
  static const Color n900 = Color(0xFF0B1A33);

  // Semantic
  static const Color success = Color(0xFF009865);
  static const Color policyGreen = Color(0xFF0B3B2A);
  static const Color warning = Color(0xFFFFC107);
  static const Color error = Color(0xFFD1453B);

  // Light surfaces
  static const Color lightBg = Color(0xFFF7FAFF);
  static const Color lightSurface = Color(0xFFFFFFFF);
  static const Color lightSurfaceAlt = Color(0xFFEAF2FF);
  static const Color lightSkyNav = Color(0xFFE1F4FF); // Paytm Light Sky top bar
  static const Color lightSkyBorder = Color(0xFFB8E2FF);

  // Dark surfaces (rich midnight navy with crisp card contrast)
  static const Color darkBg = Color(0xFF0A101D);
  static const Color darkSurface = Color(0xFF121C30);
  static const Color darkSurfaceAlt = Color(0xFF1A2742);
  static const Color darkSkyNav = Color(0xFF0E2147);
}
