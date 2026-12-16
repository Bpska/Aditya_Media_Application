import '../core/theme/stitch_icons.dart';

import 'dart:ui' as ui;

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';

import '../core/theme/app_colors.dart';
import '../core/config/app_language.dart';
import 'liquid_glass.dart';

BoxDecoration designHeaderPill(BuildContext context, {bool dark = false}) {
  final theme = Theme.of(context);
  final isDark = theme.brightness == Brightness.dark;
  return BoxDecoration(
    color: isDark
        ? AppColors.darkSurface.withValues(alpha: 0.82)
        : Colors.white.withValues(alpha: 0.82),
    borderRadius: BorderRadius.circular(28),
    border: Border.all(
      color: isDark
          ? Colors.white.withValues(alpha: 0.22)
          : Colors.white.withValues(alpha: 0.92),
      width: 1.1,
    ),
    boxShadow: [
      BoxShadow(
        color: AppColors.brown.withValues(alpha: isDark ? 0.24 : 0.08),
        blurRadius: 10,
        offset: const Offset(0, 3),
      ),
    ],
  );
}

/// Native counterparts of the supplied Stitch components (390px fluid frame).
class DesignHeader extends StatelessWidget implements PreferredSizeWidget {
  const DesignHeader(
    this.title, {
    super.key,
    this.dark = false,
    this.actions = const [],
    this.subtitle,
    this.back = true,
    this.onBack,
    this.titleContent,
  });
  final String title;
  final Widget? titleContent;
  final String? subtitle;
  final bool dark, back;
  final VoidCallback? onBack;
  final List<Widget> actions;
  @override
  Size get preferredSize => const Size.fromHeight(62);
  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final t = theme.textTheme;
    final foreground = isDark ? Colors.white : AppColors.ink;
    final titleWidget =
        titleContent ??
        Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: back
              ? CrossAxisAlignment.center
              : CrossAxisAlignment.start,
          children: [
            Text(
              AppLanguage.text(context, title),
              style: (subtitle == null ? t.titleMedium : t.headlineSmall)
                  ?.copyWith(color: foreground),
              textAlign: back ? TextAlign.center : TextAlign.start,
            ),
            if (subtitle != null)
              Text(
                subtitle!,
                style: t.bodySmall?.copyWith(
                  color: isDark ? Colors.white70 : AppColors.muted,
                ),
              ),
          ],
        );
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
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
            child: LiquidGlass(
              dark: isDark,
              blur: false,
              borderRadius: BorderRadius.circular(22),
              padding: const EdgeInsets.symmetric(horizontal: 5),
              child: IconButtonTheme(
                data: IconButtonThemeData(
                  style: IconButton.styleFrom(
                    foregroundColor: foreground,
                    minimumSize: const Size(40, 40),
                    maximumSize: const Size(40, 40),
                    padding: EdgeInsets.zero,
                    tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                  ),
                ),
                child: SizedBox(
                  height: preferredSize.height - 6,
                  child: Row(
                    children: [
                      if (back) ...[
                        DecoratedBox(
                          decoration: designHeaderPill(context, dark: dark),
                          child: IconButton(
                            tooltip: 'Go back',
                            icon: const Icon(StitchIcons.arrow_back, size: 22),
                            onPressed: () {
                              if (onBack != null) {
                                onBack!();
                              } else if (context.canPop()) {
                                context.pop();
                              } else {
                                context.go('/home');
                              }
                            },
                          ),
                        ),
                        const SizedBox(width: 8),
                      ],
                      Expanded(
                        child: Container(
                          height: 44,
                          padding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 3,
                          ),
                          decoration: BoxDecoration(
                            color: isDark
                                ? AppColors.darkSurface.withValues(alpha: 0.72)
                                : Colors.white.withValues(alpha: 0.76),
                            borderRadius: BorderRadius.circular(999),
                            border: Border.all(
                              color: isDark
                                  ? Colors.white.withValues(alpha: 0.16)
                                  : Colors.white.withValues(alpha: 0.92),
                              width: 1,
                            ),
                          ),
                          child: FittedBox(
                            alignment: back
                                ? Alignment.center
                                : Alignment.centerLeft,
                            fit: BoxFit.scaleDown,
                            child: titleWidget,
                          ),
                        ),
                      ),
                      if (actions.isEmpty && back) const SizedBox(width: 48),
                      for (final action in actions) ...[
                        const SizedBox(width: 8),
                        DecoratedBox(
                          decoration: designHeaderPill(context, dark: dark),
                          child: action,
                        ),
                      ],
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class DesignCard extends StatelessWidget {
  const DesignCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(16),
    this.onTap,
    this.color,
    this.border = false,
  });
  final Widget child;
  final EdgeInsetsGeometry padding;
  final VoidCallback? onTap;
  final Color? color;
  final bool border;
  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final base = color ?? theme.colorScheme.surfaceContainerLow;
    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: .035),
            blurRadius: 16,
            offset: const Offset(0, 5),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(24),
        clipBehavior: Clip.antiAlias,
        child: Ink(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(24),
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [
                Color.alphaBlend(
                  Colors.white.withValues(
                    alpha: theme.brightness == Brightness.dark ? .11 : .68,
                  ),
                  base,
                ),
                base,
              ],
            ),
            boxShadow: [
              BoxShadow(
                color: Colors.white.withValues(
                  alpha: theme.brightness == Brightness.dark ? .08 : .52,
                ),
                blurRadius: 2,
              ),
            ],
            border: Border.all(
              color: theme.colorScheme.outline.withValues(
                alpha: border ? .4 : .18,
              ),
            ),
          ),
          child: InkWell(
            onTap: onTap,
            child: Padding(padding: padding, child: child),
          ),
        ),
      ),
    );
  }
}

/// The hosted Stitch images require a Google session. Reuse the two actual
/// supplied reference images, drawing source regions directly at render time.
class DesignImage extends StatelessWidget {
  const DesignImage(
    this.page,
    this.index, {
    super.key,
    this.width,
    this.height,
    this.radius = 16,
    this.fit = BoxFit.cover,
  });
  final String page;
  final int index;
  final double? width, height;
  final double radius;
  final BoxFit fit;
  static final Map<String, Future<ui.Image>> _decoded = {};
  static final Map<String, ui.Image> _images = {};
  static Future<ui.Image> _decode(String asset) => _decoded.putIfAbsent(
    asset,
    () async {
      final bytes = await rootBundle.load(asset);
      final codec = await ui.instantiateImageCodec(bytes.buffer.asUint8List());
      final frame = await codec.getNextFrame();
      codec.dispose();
      _images[asset] = frame.image;
      return frame.image;
    },
  );
  bool get _logo =>
      page == 'splash' ||
      page == 'otp_login_welcome' ||
      page == 'greeting_card_studio' ||
      (page == 'home_modern_bento' && index == 0);
  Rect get _region {
    if (page == 'home_modern_bento' && index == 1) {
      return const Rect.fromLTWH(211, 123, 126, 190);
    }
    if (page == 'home_modern_bento' && index == 5 ||
        page == 'article_detail' ||
        page == 'shorts_blogs' && index == 1) {
      return const Rect.fromLTWH(110, 541, 71, 67);
    }
    final i = page == 'home_modern_bento'
        ? (index - 2).clamp(0, 2)
        : index.clamp(0, 2);
    return Rect.fromLTWH(402, [319.0, 420.0, 519.0][i], 82, 82);
  }

  @override
  Widget build(BuildContext context) {
    final asset = _logo
        ? 'assets/design/brand_logo.jpeg'
        : 'assets/design/brand_reference.jpeg';
    if (_images[asset] != null) {
      return ClipRRect(
        borderRadius: BorderRadius.circular(radius),
        child: SizedBox(
          width: width,
          height: height,
          child: CustomPaint(
            painter: _ReferenceImagePainter(
              _images[asset]!,
              _logo ? null : _region,
              fit,
            ),
            child: const SizedBox.expand(),
          ),
        ),
      );
    }
    return ClipRRect(
      borderRadius: BorderRadius.circular(radius),
      child: SizedBox(
        width: width,
        height: height,
        child: FutureBuilder<ui.Image>(
          future: _decode(asset),
          builder: (c, s) {
            if (!s.hasData) return const ColoredBox(color: AppColors.brown);
            return CustomPaint(
              painter: _ReferenceImagePainter(
                s.data!,
                _logo ? null : _region,
                fit,
              ),
              child: const SizedBox.expand(),
            );
          },
        ),
      ),
    );
  }
}

class _ReferenceImagePainter extends CustomPainter {
  const _ReferenceImagePainter(this.image, this.region, this.fit);
  final ui.Image image;
  final Rect? region;
  final BoxFit fit;
  @override
  void paint(Canvas canvas, Size size) {
    final source =
        region ??
        Rect.fromLTWH(0, 0, image.width.toDouble(), image.height.toDouble());
    final fitted = applyBoxFit(fit, source.size, size);
    final sourceRect = Alignment.center.inscribe(fitted.source, source);
    final destination = Alignment.center.inscribe(
      fitted.destination,
      Offset.zero & size,
    );
    canvas.drawImageRect(
      image,
      sourceRect,
      destination,
      Paint()..filterQuality = FilterQuality.high,
    );
  }

  @override
  bool shouldRepaint(covariant _ReferenceImagePainter old) =>
      old.image != image || old.region != region || old.fit != fit;
}

class DesignButton extends StatelessWidget {
  const DesignButton(
    this.label, {
    super.key,
    this.onPressed,
    this.icon,
    this.color = AppColors.amber,
    this.compact = false,
    this.height,
    this.iconFirst = false,
  });
  final String label;
  final VoidCallback? onPressed;
  final IconData? icon;
  final Color color;
  final bool compact;
  final double? height;
  final bool iconFirst;
  @override
  Widget build(BuildContext context) {
    final enabled = onPressed != null;
    final isPrimary = color == AppColors.amber && enabled;
    final fg = !enabled
        ? AppColors.muted
        : (color == AppColors.gold ? AppColors.ink : Colors.white);
    final btnHeight = height ?? (compact ? 30 : 46);
    final radius = BorderRadius.circular(999);

    final content = Row(
      mainAxisSize: MainAxisSize.min,
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        if (iconFirst && icon != null) ...[
          Icon(icon, size: compact ? 16 : 18, color: fg),
          const SizedBox(width: 8),
        ],
        Flexible(
          child: Text(
            label,
            textAlign: TextAlign.center,
            style:
                (compact
                        ? Theme.of(context).textTheme.labelSmall
                        : Theme.of(context).textTheme.labelLarge)
                    ?.copyWith(color: fg, fontWeight: FontWeight.w700),
          ),
        ),
        if (icon != null && !iconFirst) ...[
          const SizedBox(width: 6),
          Icon(icon, size: compact ? 16 : 18, color: fg),
        ],
      ],
    );

    final List<Color> gradientColors = !enabled
        ? [AppColors.n100, AppColors.n200]
        : isPrimary
        ? [
            AppColors.amber.withValues(alpha: 0.94),
            AppColors.brown.withValues(alpha: 0.96),
          ]
        : [
            color.withValues(alpha: 0.92),
            Color.lerp(color, Colors.black, 0.14)!.withValues(alpha: 0.96),
          ];

    return DecoratedBox(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: gradientColors,
        ),
        borderRadius: radius,
        border: Border.all(
          color: enabled
              ? Colors.white.withValues(alpha: 0.48)
              : AppColors.outline,
          width: 1.1,
        ),
        boxShadow: enabled
            ? [
                BoxShadow(
                  color: (isPrimary ? AppColors.brown : color).withValues(
                    alpha: 0.24,
                  ),
                  blurRadius: 14,
                  offset: const Offset(0, 5),
                ),
              ]
            : null,
      ),
      child: ClipRRect(
        borderRadius: radius,
        child: Stack(
          alignment: Alignment.center,
          children: [
            if (enabled)
              Positioned(
                left: 0,
                right: 0,
                top: 0,
                height: btnHeight * 0.48,
                child: IgnorePointer(
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [
                          Colors.white.withValues(alpha: 0.36),
                          Colors.white.withValues(alpha: 0.0),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            Material(
              color: Colors.transparent,
              borderRadius: radius,
              child: InkWell(
                borderRadius: radius,
                onTap: onPressed,
                child: Container(
                  height: btnHeight,
                  padding: EdgeInsets.symmetric(horizontal: compact ? 14 : 22),
                  alignment: Alignment.center,
                  child: content,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class DesignTabs extends StatelessWidget {
  const DesignTabs({
    super.key,
    required this.labels,
    required this.selected,
    required this.onSelected,
    this.gap = 4,
  });
  final List<String> labels;
  final int selected;
  final ValueChanged<int> onSelected;
  final double gap;
  @override
  Widget build(BuildContext context) => Row(
    children: [
      for (int i = 0; i < labels.length; i++) ...[
        if (i > 0) SizedBox(width: gap),
        Expanded(
          child: Material(
            color: i == selected
                ? AppColors.crimson
                : (Theme.of(context).brightness == Brightness.light
                      ? AppColors.card
                      : AppColors.darkSurface),
            borderRadius: BorderRadius.circular(999),
            child: InkWell(
              borderRadius: BorderRadius.circular(999),
              onTap: () => onSelected(i),
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 8),
                child: Text(
                  labels[i],
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.labelSmall
                      ?.copyWith(color: i == selected ? Colors.white : null),
                ),
              ),
            ),
          ),
        ),
      ],
    ],
  );
}

class SectionHeading extends StatelessWidget {
  const SectionHeading(this.title, {super.key, this.action, this.onTap});
  final String title;
  final String? action;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) => Row(
    children: [
      Expanded(
        child: Text(
          AppLanguage.text(context, title),
          style: Theme.of(context).textTheme.headlineSmall,
        ),
      ),
      if (action != null)
        InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(99),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                action!,
                style: Theme.of(context).textTheme.labelSmall
                    ?.copyWith(color: AppColors.crimson),
              ),
              const SizedBox(width: 4),
              const Icon(
                StitchIcons.arrow_forward,
                size: 16,
                color: AppColors.crimson,
              ),
            ],
          ),
        ),
    ],
  );
}

class DesignEmpty extends StatelessWidget {
  const DesignEmpty(
    this.title,
    this.message, {
    super.key,
    this.icon = StitchIcons.search_off,
    this.action,
  });
  final String title, message;
  final IconData icon;
  final Widget? action;
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 48),
    child: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 40, color: AppColors.muted),
        const SizedBox(height: 16),
        Text(
          title,
          style: Theme.of(context).textTheme.headlineSmall,
          textAlign: TextAlign.center,
        ),
        const SizedBox(height: 8),
        Text(message, textAlign: TextAlign.center),
        if (action != null) ...[const SizedBox(height: 16), action!],
      ],
    ),
  );
}

const designListPadding = EdgeInsets.fromLTRB(16, 16, 16, 112);

class MediaPaneSwitcher extends StatelessWidget {
  const MediaPaneSwitcher({
    super.key,
    required this.blogs,
    required this.onShorts,
    required this.onBlogs,
    this.dark = false,
  });
  final bool blogs, dark;
  final VoidCallback onShorts, onBlogs;
  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(4),
    decoration: BoxDecoration(
      color: dark ? AppColors.brownDeep.withValues(alpha: .75) : AppColors.card,
      borderRadius: BorderRadius.circular(999),
      border: Border.all(
        color: dark ? AppColors.amber.withValues(alpha: .3) : AppColors.outline,
      ),
    ),
    child: Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        for (int i = 0; i < 2; i++)
          InkWell(
            borderRadius: BorderRadius.circular(999),
            onTap: i == 0 ? onShorts : onBlogs,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
              decoration: BoxDecoration(
                color: (i == 1) == blogs ? AppColors.amber : null,
                borderRadius: BorderRadius.circular(999),
              ),
              child: Text(
                i == 0 ? 'Shorts' : 'Blogs',
                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                  color: (i == 1) == blogs
                      ? AppColors.ink
                      : dark
                      ? Colors.white.withValues(alpha: .85)
                      : AppColors.muted,
                ),
              ),
            ),
          ),
      ],
    ),
  );
}
