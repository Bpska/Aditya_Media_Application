import 'package:material_ui/material_ui.dart';

/// THE single colour palette for Aditya Media. One source of truth.
/// Brand: Logo Brown + Sun Amber on a Warm Cream base, rooted in Odia/Jatra culture.
/// Exact hex values pixel-sampled from the approved 19-screen design spec
/// (docs/DESIGN_SPEC_18_SCREENS.md) — do not drift from these.
/// Do not hardcode colours in screens — reference these tokens (or the Theme).
class AppColors {
  AppColors._();

  // Brand
  static const Color ink = Color(0xFF1A1210); // near-black, warm-toned
  static const Color brown = Color(
    0xFF45180C,
  ); // Logo Brown — primary (headers, splash bg)
  static const Color brownBright = Color(
    0xFF6B2A17,
  ); // lighter brown for dark-theme primary
  static const Color brownDeep = Color(
    0xFF2B0E06,
  ); // deep maroon variant (e.g. article header)
  static const Color amber = Color(
    0xFFFE9A00,
  ); // Sun Amber — accent / primary CTA
  static const Color crimson = Color(0xFFA81C1C);
  static const Color card = Color(0xFFFDF8EC);
  static const Color outline = Color(0xFFE6D7C3);
  static const Color muted = Color(0xFF534340);

  // Neutral ramp
  static const Color n0 = Color(0xFFFFFFFF);
  static const Color n50 = Color(0xFFFFFDF3); // Warm Cream
  static const Color n100 = Color(0xFFF3EDE0);
  static const Color n200 = Color(0xFFE6D7C3);
  static const Color n300 = Color(0xFFCBB9A4);
  static const Color n500 = Color(0xFF8A7568);
  static const Color n700 = Color(0xFF3A2E27);
  static const Color n900 = Color(0xFF1A1210);

  // Semantic
  static const Color success = Color(0xFF009865); // Village-directory green
  static const Color policyGreen = Color(
    0xFF0B3B2A,
  ); // insurance digital policy card
  static const Color warning = Color(0xFFFE9A00); // same as Sun Amber
  static const Color error = Color(0xFFD1453B);

  // Light surfaces
  static const Color lightBg = Color(0xFFFFFDF3); // Warm Cream
  static const Color lightSurface = Color(0xFFFFFFFF);
  static const Color lightSurfaceAlt = Color(0xFFF3EDE2);

  // Dark surfaces
  static const Color darkBg = Color(0xFF17100C);
  static const Color darkSurface = Color(0xFF231712);
  static const Color darkSurfaceAlt = Color(0xFF2D1E17);
}
