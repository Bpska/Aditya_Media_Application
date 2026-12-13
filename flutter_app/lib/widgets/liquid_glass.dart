import 'dart:ui';

import 'package:material_ui/material_ui.dart';

import '../core/theme/app_colors.dart';

/// Apple iOS 18 / visionOS Liquid Glass surface with all four material properties:
/// 1. Real background refraction: Backdrop blur (22px) + color saturation boost (165%)
/// 2. True translucent tint (~52–58% opacity) so scrolling content genuinely refracts through
/// 3. 1px specular rim border (bright white top highlight fading toward bottom)
/// 4. Top-edge subsurface light bloom highlight
///
/// Respects OS high-contrast / reduced-transparency settings by falling back
/// to a solid surface when `highContrast` or `disableAnimations` is active.
class LiquidGlass extends StatelessWidget {
  const LiquidGlass({
    super.key,
    required this.child,
    required this.borderRadius,
    this.dark = false,
    this.padding,
    this.tintOpacity,
    this.blur = true,
  });

  final Widget child;
  final BorderRadius borderRadius;
  final bool dark;
  final EdgeInsetsGeometry? padding;
  final double? tintOpacity;
  final bool blur;

  static List<double> _saturationMatrix(double s) {
    final inv = 1 - s;
    const r = 0.2126;
    const g = 0.7152;
    const b = 0.0722;
    return [
      r * inv + s,
      g * inv,
      b * inv,
      0,
      0,
      r * inv,
      g * inv + s,
      b * inv,
      0,
      0,
      r * inv,
      g * inv,
      b * inv + s,
      0,
      0,
      0,
      0,
      0,
      1,
      0,
    ];
  }

  @override
  Widget build(BuildContext context) {
    final reduceTransparency =
        MediaQuery.highContrastOf(context) ||
        MediaQuery.disableAnimationsOf(context);

    final effectiveOpacity = tintOpacity ?? 0.56;
    final tintColor = reduceTransparency
        ? (dark ? AppColors.darkSurface : AppColors.lightSurface)
        : (dark
              ? const Color(0xFF0A1936).withValues(alpha: effectiveOpacity)
              : const Color(0xFFF4F8FF).withValues(alpha: effectiveOpacity));

    final inner = CustomPaint(
      foregroundPainter: _GlassRimPainter(
        borderRadius: borderRadius,
        dark: dark,
      ),
      child: DecoratedBox(
        decoration: BoxDecoration(color: tintColor, borderRadius: borderRadius),
        child: Stack(
          children: [
            // Soft top inner specular bloom (Property 4)
            Positioned(
              left: 0,
              right: 0,
              top: 0,
              height: 16,
              child: IgnorePointer(
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    borderRadius: borderRadius,
                    gradient: LinearGradient(
                      begin: Alignment.topCenter,
                      end: Alignment.bottomCenter,
                      colors: [
                        Colors.white.withValues(alpha: dark ? 0.24 : 0.62),
                        Colors.white.withValues(alpha: 0.0),
                      ],
                    ),
                  ),
                ),
              ),
            ),
            if (padding != null)
              Padding(padding: padding!, child: child)
            else
              child,
          ],
        ),
      ),
    );

    if (reduceTransparency || !blur) {
      return RepaintBoundary(
        child: ClipRRect(borderRadius: borderRadius, child: inner),
      );
    }

    return RepaintBoundary(
      child: ClipRRect(
        borderRadius: borderRadius,
        child: BackdropFilter(
          filter: ImageFilter.compose(
            outer: ImageFilter.blur(sigmaX: 12, sigmaY: 12),
            inner: ColorFilter.matrix(_saturationMatrix(1.65)),
          ),
          child: inner,
        ),
      ),
    );
  }
}

class _GlassRimPainter extends CustomPainter {
  const _GlassRimPainter({required this.borderRadius, required this.dark});
  final BorderRadius borderRadius;
  final bool dark;

  @override
  void paint(Canvas canvas, Size size) {
    final rect = Offset.zero & size;
    final rrect = borderRadius.toRRect(rect).deflate(0.5);
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.15
      ..shader = LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [
          Colors.white.withValues(alpha: dark ? 0.55 : 0.88),
          (dark ? Colors.white : AppColors.brown).withValues(
            alpha: dark ? 0.16 : 0.22,
          ),
        ],
      ).createShader(rect);
    canvas.drawRRect(rrect, paint);
  }

  @override
  bool shouldRepaint(_GlassRimPainter old) =>
      old.borderRadius != borderRadius || old.dark != dark;
}
