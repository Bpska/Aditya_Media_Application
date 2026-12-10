import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_spacing.dart';

/// 3 category tabs with an amber filled-pill active state.
/// Spec section 5 (Home Feed): ଆପଣଙ୍କ ପାଇଁ / ଜାତ୍ରା ଖବର / ଲେଖା ଓ ନୁଷ.
class CategoryTabs extends StatelessWidget {
  const CategoryTabs({
    super.key,
    this.labels = const ['ଆପଣଙ୍କ ପାଇଁ', 'ଜାତ୍ରା ଖବର', 'ଲେଖା ଓ ନୁଷ'],
    required this.selectedIndex,
    required this.onSelected,
  });

  final List<String> labels;
  final int selectedIndex;
  final ValueChanged<int> onSelected;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 40,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: AppSpacing.lg),
        itemCount: labels.length,
        separatorBuilder: (_, _) => const SizedBox(width: AppSpacing.sm),
        itemBuilder: (context, i) {
          final active = i == selectedIndex;
          return ChoiceChip(
            label: Text(labels[i]),
            selected: active,
            onSelected: (_) => onSelected(i),
            showCheckmark: false,
            selectedColor: AppColors.amber,
            backgroundColor: Theme.of(context)
                .colorScheme
                .surfaceContainerHighest,
            labelStyle: TextStyle(
              color: active
                  ? Colors.white
                  : Theme.of(context).colorScheme.onSurface,
              fontWeight: FontWeight.w700,
            ),
            shape: const StadiumBorder(),
            side: BorderSide.none,
          );
        },
      ),
    );
  }
}
