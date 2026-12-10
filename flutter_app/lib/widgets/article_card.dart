import 'package:cached_network_image/cached_network_image.dart';
import 'package:material_ui/material_ui.dart';

import '../core/theme/app_colors.dart';
import '../core/theme/app_spacing.dart';
import '../data/models/article_model.dart';

/// Rough reading-time estimate until the API exposes one: ~200 wpm off the
/// summary/title word count, minimum 1 minute.
int _estimateReadMinutes(ArticleModel a) {
  final words = ('${a.summary ?? ''} ${a.title}')
      .trim()
      .split(RegExp(r'\s+'))
      .where((w) => w.isNotEmpty)
      .length;
  return (words / 40).ceil().clamp(1, 15);
}

class ArticleCard extends StatelessWidget {
  const ArticleCard({
    super.key,
    required this.article,
    this.onTap,
    this.onBookmark,
    this.onShare,
  });
  final ArticleModel article;
  final VoidCallback? onTap;
  final VoidCallback? onBookmark;
  final VoidCallback? onShare;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final scheme = Theme.of(context).colorScheme;
    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (article.coverUrl != null)
              AspectRatio(
                aspectRatio: 16 / 9,
                child: CachedNetworkImage(
                  imageUrl: article.coverUrl!,
                  fit: BoxFit.cover,
                  // Decode to the size actually shown instead of the full upload.
                  memCacheWidth:
                      (MediaQuery.sizeOf(context).width.clamp(0, 720) *
                              MediaQuery.devicePixelRatioOf(context))
                          .round(),
                  fadeInDuration: const Duration(milliseconds: 150),
                  placeholder: (c, _) =>
                      Container(color: scheme.surfaceContainerHighest),
                  errorWidget: (c, _, _) => Container(
                    color: scheme.surfaceContainerHighest,
                    child: const Icon(Icons.image_outlined),
                  ),
                ),
              )
            else
              AspectRatio(
                aspectRatio: 16 / 9,
                child: Container(
                  color: scheme.surfaceContainerHighest,
                  child: const Center(
                    child: Icon(Icons.image_outlined, size: 32),
                  ),
                ),
              ),
            Padding(
              padding: const EdgeInsets.all(AppSpacing.lg),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      if (article.isBreaking)
                        Container(
                          margin: const EdgeInsets.only(right: AppSpacing.sm),
                          padding: const EdgeInsets.symmetric(
                            horizontal: AppSpacing.sm,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: AppColors.error.withValues(alpha: 0.12),
                            borderRadius: BorderRadius.circular(AppSpacing.rSm),
                          ),
                          child: Text(
                            'BREAKING',
                            style: t.bodySmall?.copyWith(
                              color: AppColors.error,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                      if (article.categoryLabel != null)
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: AppSpacing.sm,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: AppColors.amber.withValues(alpha: 0.12),
                            borderRadius: BorderRadius.circular(AppSpacing.rSm),
                          ),
                          child: Text(
                            article.categoryLabel!.toUpperCase(),
                            style: t.bodySmall?.copyWith(
                              color: AppColors.amber,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: AppSpacing.sm),
                  Text(
                    article.title,
                    style: t.titleMedium,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                  if (article.summary != null) ...[
                    const SizedBox(height: AppSpacing.xs),
                    Text(
                      article.summary!,
                      style: t.bodySmall,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                  const SizedBox(height: AppSpacing.sm),
                  Row(
                    children: [
                      if (article.authorName != null) ...[
                        const Icon(
                          Icons.verified_rounded,
                          size: 14,
                          color: AppColors.success,
                        ),
                        const SizedBox(width: 4),
                        Flexible(
                          child: Text(
                            article.authorName!,
                            style: t.bodySmall?.copyWith(
                              fontWeight: FontWeight.w600,
                            ),
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        const SizedBox(width: AppSpacing.sm),
                        Text('·', style: t.bodySmall),
                        const SizedBox(width: AppSpacing.sm),
                      ],
                      Text(
                        '${_estimateReadMinutes(article)} ପଢ଼ା ସମୟ',
                        style: t.bodySmall,
                      ),
                      const Spacer(),
                      InkWell(
                        onTap: onBookmark,
                        child: Padding(
                          padding: const EdgeInsets.all(4),
                          child: Icon(
                            Icons.bookmark_border_rounded,
                            size: 18,
                            color: scheme.onSurfaceVariant,
                          ),
                        ),
                      ),
                      InkWell(
                        onTap: onShare,
                        child: Padding(
                          padding: const EdgeInsets.all(4),
                          child: Icon(
                            Icons.share_outlined,
                            size: 18,
                            color: scheme.onSurfaceVariant,
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
