import '../../core/theme/stitch_icons.dart';

import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:share_plus/share_plus.dart';
import 'package:intl/intl.dart';

import '../../core/theme/app_colors.dart';
import '../../data/models/engagement_model.dart';
import '../../providers/app_providers.dart';
import '../../providers/engagement_provider.dart';
import '../../providers/auth_controller.dart';
import '../../widgets/design_widgets.dart';
import '../../widgets/async_views.dart';

class PollScreen extends ConsumerWidget {
  const PollScreen({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final polls = ref.watch(activePollsProvider);
    final t = Theme.of(context).textTheme;
    return Scaffold(
      appBar: DesignHeader(
        'Community Poll',
        actions: [
          IconButton(
            tooltip: 'Share poll',
            onPressed: polls.asData?.value.isNotEmpty == true
                ? () => SharePlus.instance.share(
                    ShareParams(text: polls.asData!.value.first.question),
                  )
                : null,
            icon: const Icon(StitchIcons.share_outlined, size: 20),
          ),
        ],
      ),
      body: polls.when(
        loading: () => const LoadingView(),
        error: (e, _) => ErrorView(
          message: e.toString(),
          onRetry: () => ref.invalidate(activePollsProvider),
        ),
        data: (list) {
          if (list.isEmpty) {
            return const DesignEmpty(
              'No active polls',
              'New community topics will appear here.',
              icon: StitchIcons.poll,
            );
          }
          final past = list.where((p) => !p.isActive).toList();
          return RefreshIndicator(
            onRefresh: () async {
              ref.invalidate(activePollsProvider);
              await ref.read(activePollsProvider.future);
            },
            child: ListView(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 112),
              children: [
                for (final p in list.where((p) => p.isActive)) ...[
                  _PollCard(key: ValueKey(p.id), poll: p),
                  const SizedBox(height: 24),
                ],
                if (past.isNotEmpty) ...[
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 4),
                    child: Text(
                      'PREVIOUS RESULTS',
                      style: t.labelSmall?.copyWith(color: AppColors.muted),
                    ),
                  ),
                  const SizedBox(height: 8),
                  for (final p in past) ...[
                    DesignCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(p.question, style: t.titleMedium),
                          const SizedBox(height: 8),
                          Row(
                            children: [
                              Expanded(
                                child: Text(
                                  p.options.isEmpty ? '' : _winner(p),
                                  style: t.bodySmall,
                                ),
                              ),
                              Text(
                                '${NumberFormat.decimalPattern().format(p.totalVotes)} votes',
                                style: t.bodySmall,
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 12),
                  ],
                ],
              ],
            ),
          );
        },
      ),
    );
  }

  String _winner(PollModel p) {
    final options = [...p.options]..sort((a, b) => b.voteCount - a.voteCount);
    return '${options.first.label} · ${p.totalVotes == 0 ? 0 : (options.first.voteCount * 100 / p.totalVotes).round()}%';
  }
}

class _PollCard extends ConsumerStatefulWidget {
  const _PollCard({super.key, required this.poll});
  final PollModel poll;
  @override
  ConsumerState<_PollCard> createState() => _PollCardState();
}

class _PollCardState extends ConsumerState<_PollCard> {
  bool _busy = false;
  String? _selected;
  Future<void> _vote(String id) async {
    if (ref.read(authControllerProvider).isGuest) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Sign in to cast your vote.')),
      );
      return;
    }
    setState(() => _busy = true);
    try {
      await ref.read(engagementRepositoryProvider).vote(widget.poll.id, id);
      if (mounted) setState(() => _selected = id);
      ref.invalidate(activePollsProvider);
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final p = widget.poll;
    final t = Theme.of(context).textTheme;
    final total = p.totalVotes;
    return DesignCard(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Text(
                'WEEKLY TOPIC',
                style: t.labelSmall?.copyWith(
                  color: AppColors.crimson,
                  letterSpacing: 1.1,
                ),
              ),
              const Spacer(),
              Text(
                '${NumberFormat.decimalPattern().format(total)} votes',
                style: t.bodySmall,
              ),
            ],
          ),
          const SizedBox(height: 16),
          Text(p.question, style: t.headlineSmall),
          const SizedBox(height: 16),
          for (int i = 0; i < p.options.length; i++) ...[
            if (i > 0) const SizedBox(height: 8),
            Material(
              color: AppColors.n50,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(24),
                side: const BorderSide(color: AppColors.outline),
              ),
              clipBehavior: Clip.antiAlias,
              child: InkWell(
                onTap: _busy || _selected != null || !p.isActive
                    ? null
                    : () => _vote(p.options[i].id),
                child: Stack(
                  children: [
                    if (_selected != null)
                      Positioned.fill(
                        child: FractionallySizedBox(
                          alignment: Alignment.centerLeft,
                          widthFactor: total == 0
                              ? 0
                              : p.options[i].voteCount / total,
                          child: const ColoredBox(color: AppColors.n100),
                        ),
                      ),
                    Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 17,
                        vertical: 13,
                      ),
                      child: Row(
                        children: [
                          Expanded(
                            child: Text(
                              p.options[i].label,
                              style: t.titleMedium,
                            ),
                          ),
                          if (_selected != null)
                            Text(
                              '${total == 0 ? 0 : (p.options[i].voteCount * 100 / total).round()}%',
                              style: t.labelSmall?.copyWith(
                                color: _selected == p.options[i].id
                                    ? AppColors.crimson
                                    : AppColors.muted,
                              ),
                            ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
          const SizedBox(height: 16),
          Text(
            _busy
                ? 'Submitting vote…'
                : _selected == null
                ? 'Tap an option to cast your vote.'
                : 'Your vote has been recorded.',
            style: t.bodySmall,
          ),
        ],
      ),
    );
  }
}
