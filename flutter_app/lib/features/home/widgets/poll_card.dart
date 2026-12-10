import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_spacing.dart';
import '../../../providers/poll_provider.dart';

/// Community-poll card embedded inline in the feed: green "ଆପଣଙ୍କ ମତ" tag,
/// question, radio options, "ଭୋଟ୍ ଦିଅନ୍ତୁ ଓ ଫଳାଫଳ ଦେଖନ୍ତୁ" CTA. Spec section 5.
class PollCard extends ConsumerWidget {
  const PollCard({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(communityPollProvider);
    final controller = ref.read(communityPollProvider.notifier);
    final t = Theme.of(context).textTheme;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.lg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.symmetric(
                horizontal: AppSpacing.sm,
                vertical: 2,
              ),
              decoration: BoxDecoration(
                color: AppColors.success.withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(AppSpacing.rSm),
              ),
              child: const Text(
                'ଆପଣଙ୍କ ମତ',
                style: TextStyle(
                  color: AppColors.success,
                  fontWeight: FontWeight.w700,
                  fontSize: 12,
                ),
              ),
            ),
            const SizedBox(height: AppSpacing.sm),
            Text(state.question, style: t.titleMedium),
            const SizedBox(height: AppSpacing.sm),
            if (!state.voted)
              RadioGroup<int>(
                groupValue: state.selectedIndex,
                onChanged: (v) {
                  if (v != null) controller.select(v);
                },
                child: Column(
                  children: [
                    for (var i = 0; i < state.options.length; i++)
                      RadioListTile<int>(
                        value: i,
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        activeColor: AppColors.success,
                        title: Text(
                          state.options[i].label,
                          style: t.bodyMedium,
                        ),
                      ),
                  ],
                ),
              )
            else
              for (final o in state.options)
                _resultBar(context, o, state.totalVotes),
            const SizedBox(height: AppSpacing.sm),
            if (!state.voted)
              InkWell(
                onTap: state.selectedIndex == null ? null : controller.vote,
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      'ଭୋଟ୍ ଦିଅନ୍ତୁ ଓ ଫଳାଫଳ ଦେଖନ୍ତୁ',
                      style: t.bodyMedium?.copyWith(
                        color: state.selectedIndex == null
                            ? AppColors.n500
                            : AppColors.success,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    Icon(
                      Icons.chevron_right_rounded,
                      color: state.selectedIndex == null
                          ? AppColors.n500
                          : AppColors.success,
                    ),
                  ],
                ),
              )
            else
              Text('ମୋଟ ଭୋଟ୍: ${state.totalVotes}', style: t.bodySmall),
          ],
        ),
      ),
    );
  }

  Widget _resultBar(BuildContext context, PollOption o, int total) {
    final pct = total == 0 ? 0.0 : o.votes / total;
    final t = Theme.of(context).textTheme;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(child: Text(o.label, style: t.bodySmall)),
              Text(
                '${(pct * 100).round()}%',
                style: t.bodySmall?.copyWith(fontWeight: FontWeight.w700),
              ),
            ],
          ),
          const SizedBox(height: 4),
          ClipRRect(
            borderRadius: BorderRadius.circular(AppSpacing.rSm),
            child: LinearProgressIndicator(
              value: pct,
              minHeight: 8,
              backgroundColor: AppColors.n100,
              valueColor: const AlwaysStoppedAnimation(AppColors.success),
            ),
          ),
        ],
      ),
    );
  }
}
