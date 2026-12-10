import 'package:material_ui/material_ui.dart';

import '../core/theme/app_colors.dart';

/// Simple brand wordmark: "Aditya Media" — adapts for light or dark/brown surfaces.
class AppLogo extends StatelessWidget {
  const AppLogo({super.key, this.fontSize = 26, this.onDark = false});
  final double fontSize;
  final bool onDark;

  @override
  Widget build(BuildContext context) {
    final base = Theme.of(context).textTheme.headlineMedium;
    final firstColor = onDark
        ? AppColors.n0
        : Theme.of(context).colorScheme.onSurface;
    final secondColor = onDark ? AppColors.amber : AppColors.brown;
    return RichText(
      text: TextSpan(
        style: base?.copyWith(fontSize: fontSize, color: firstColor),
        children: [
          const TextSpan(text: 'Aditya '),
          TextSpan(
            text: 'Media',
            style: TextStyle(color: secondColor),
          ),
        ],
      ),
    );
  }
}
