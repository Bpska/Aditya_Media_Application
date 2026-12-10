import 'package:material_ui/material_ui.dart';

import '../theme/app_spacing.dart';

/// Material 3 window-size classes. Every screen adapts from these, so the same
/// build works on small phones, large phones, foldables, tablets and Chromebooks.
enum WindowSize { compact, medium, expanded }

class Breakpoints {
  Breakpoints._();
  static const double medium =
      600; // large phones landscape, small tablets, foldables
  static const double expanded =
      840; // tablets, unfolded foldables, Chromebooks
  static const double maxContentWidth =
      720; // readable line length on big screens
  static const double maxFormWidth = 480;
}

extension ResponsiveContext on BuildContext {
  Size get screenSize => MediaQuery.sizeOf(this);

  WindowSize get windowSize {
    final w = screenSize.width;
    if (w >= Breakpoints.expanded) return WindowSize.expanded;
    if (w >= Breakpoints.medium) return WindowSize.medium;
    return WindowSize.compact;
  }

  bool get isCompact => windowSize == WindowSize.compact;

  double get pageGutter => switch (windowSize) {
    WindowSize.compact => AppSpacing.lg,
    WindowSize.medium => AppSpacing.xl,
    WindowSize.expanded => AppSpacing.xxl,
  };

  /// Padding for scrolling lists: content stays centred at a readable width on
  /// wide screens, while the whole screen width still scrolls.
  EdgeInsets get listPadding {
    final side = ((screenSize.width - Breakpoints.maxContentWidth) / 2).clamp(
      pageGutter,
      double.infinity,
    );
    return EdgeInsets.symmetric(horizontal: side, vertical: pageGutter);
  }
}

/// For form-style screens (language, login, OTP): scrolls when the screen is short
/// (landscape, split-screen, small phones, large font) and stays centred and narrow
/// on tablets. Same signature as Padding, so it is a drop-in replacement.
class ScrollablePage extends StatelessWidget {
  const ScrollablePage({super.key, required this.padding, required this.child});
  final EdgeInsetsGeometry padding;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) => SingleChildScrollView(
        keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
        child: Center(
          child: ConstrainedBox(
            constraints: BoxConstraints(
              minHeight: constraints.maxHeight,
              maxWidth: Breakpoints.maxFormWidth,
            ),
            child: IntrinsicHeight(
              child: Padding(padding: padding, child: child),
            ),
          ),
        ),
      ),
    );
  }
}
