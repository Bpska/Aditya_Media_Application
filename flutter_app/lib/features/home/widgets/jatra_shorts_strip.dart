import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_spacing.dart';

class JatraShortItem {
  const JatraShortItem({
    required this.category,
    required this.viewCount,
    this.thumbUrl,
  });
  final String category;
  final int viewCount;
  final String? thumbUrl;
}

/// "ଜାତ୍ରା ଶିକ୍ଳ" (Jatra Shorts) horizontal strip: dark reel-thumbnail cards
/// with a category tag and a view-count + play icon. Spec section 5.
class JatraShortsStrip extends StatelessWidget {
  const JatraShortsStrip({
    super.key,
    required this.items,
    this.onSeeAll,
    this.onItemTap,
  });
  final List<JatraShortItem> items;
  final VoidCallback? onSeeAll;
  final ValueChanged<int>? onItemTap;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: AppSpacing.lg),
          child: Row(
            children: [
              Expanded(
                child: Text(
                  'ଜାତ୍ରା ଶିକ୍ଳ',
                  style: t.titleMedium?.copyWith(fontWeight: FontWeight.w700),
                ),
              ),
              InkWell(
                onTap: onSeeAll,
                child: Text(
                  'ସବୁ ଦେଖନ୍ତୁ',
                  style: t.bodySmall?.copyWith(fontWeight: FontWeight.w700),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: AppSpacing.sm),
        SizedBox(
          height: 180,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: AppSpacing.lg),
            itemCount: items.length,
            separatorBuilder: (_, _) => const SizedBox(width: AppSpacing.sm),
            itemBuilder: (context, i) {
              final item = items[i];
              return InkWell(
                onTap: onItemTap == null ? null : () => onItemTap!(i),
                borderRadius: BorderRadius.circular(AppSpacing.rMd),
                child: Container(
                  width: 110,
                  decoration: BoxDecoration(
                    color: AppColors.brown,
                    borderRadius: BorderRadius.circular(AppSpacing.rMd),
                  ),
                  padding: const EdgeInsets.all(AppSpacing.sm),
                  child: Stack(
                    children: [
                      Positioned(
                        top: 0,
                        left: 0,
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: AppSpacing.sm,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.18),
                            borderRadius: BorderRadius.circular(AppSpacing.rSm),
                          ),
                          child: Text(
                            item.category,
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 10,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                      ),
                      const Align(
                        alignment: Alignment.center,
                        child: Icon(
                          Icons.play_circle_fill_rounded,
                          color: Colors.white,
                          size: 32,
                        ),
                      ),
                      Positioned(
                        bottom: 0,
                        left: 0,
                        child: Row(
                          children: [
                            const Icon(
                              Icons.play_arrow_rounded,
                              color: Colors.white,
                              size: 14,
                            ),
                            const SizedBox(width: 2),
                            Text(
                              '${item.viewCount}',
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 11,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
        ),
      ],
    );
  }
}
