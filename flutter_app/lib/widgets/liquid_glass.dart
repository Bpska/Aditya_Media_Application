import 'dart:ui';

import 'package:material_ui/material_ui.dart';

import '../core/theme/app_colors.dart';

/// Apple Liquid Glass surface with all four required material properties:
/// 1. Backdrop blur (24px) + saturation boost (165%)
/// 2. Semantic low-opacity tint (warm cream in light, deep brown/ink in dark)
/// 3. 1px gradient rim border (bright top edge fading toward bottom)
/// 4. Top-edge inner light bloom highlight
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
  });

  final Widget child;
  final BorderRadius borderRadius;
  final bool dark;
  final EdgeInsetsGeometry? padding;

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

    final tintColor = reduceTransparency
        ? (dark ? AppColors.darkSurface : AppColors.lightSurface)
        : (dark
              ? AppColors.brownDeep.withValues(alpha: 0.68)
              : Color.alphaBlend(
                  AppColors.brown.withValues(alpha: 0.05),
                  AppColors.lightSurface,
                ).withValues(alpha: 0.92));

    final inner = CustomPaint(
      foregroundPainter: _GlassRimPainter(
        borderRadius: borderRadius,
        dark: dark,
      ),
      child: DecoratedBox(
        decoration: BoxDecoration(color: tintColor, borderRadius: borderRadius),
        child: Stack(
          children: [
            // Soft top inner bloom highlight (Property 4)
            Positioned(
              left: 0,
              right: 0,
              top: 0,
              height: 10,
              child: IgnorePointer(
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    borderRadius: borderRadius,
                    gradient: LinearGradient(
                      begin: Alignment.topCenter,
                      end: Alignment.bottomCenter,
                      colors: [
                        Colors.white.withValues(alpha: dark ? 0.24 : 0.55),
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

    if (reduceTransparency) {
      return ClipRRect(borderRadius: borderRadius, child: inner);
    }

    return ClipRRect(
      borderRadius: borderRadius,
      child: BackdropFilter(
        filter: ImageFilter.compose(
          outer: ImageFilter.blur(sigmaX: 14, sigmaY: 14),
          inner: ColorFilter.matrix(_saturationMatrix(1.65)),
        ),
        child: inner,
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
      ..strokeWidth = 1.0
      ..shader = LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [
          dark
              ? Colors.white.withValues(alpha: 0.42)
              : AppColors.brown.withValues(alpha: 0.16),
          dark
              ? Colors.white.withValues(alpha: 0.10)
              : AppColors.brown.withValues(alpha: 0.24),
        ],
      ).createShader(rect);
    canvas.drawRRect(rrect, paint);
  }

  @override
  bool shouldRepaint(_GlassRimPainter old) =>
      old.borderRadius != borderRadius || old.dark != dark;
}
