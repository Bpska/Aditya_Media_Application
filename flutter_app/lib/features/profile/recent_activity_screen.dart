import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';

import '../../providers/auth_controller.dart';
import '../../providers/recent_activity_provider.dart';
import '../../widgets/async_views.dart';
import '../../widgets/design_widgets.dart';

class RecentActivityScreen extends ConsumerStatefulWidget {
  const RecentActivityScreen({super.key});

  @override
  ConsumerState<RecentActivityScreen> createState() =>
      _RecentActivityScreenState();
}

class _RecentActivityScreenState extends ConsumerState<RecentActivityScreen> {
  String? _filter;

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(authControllerProvider.select((s) => s.user));
    final activity = ref.watch(recentActivityProvider);
    return Scaffold(
      appBar: const DesignHeader('Recent Activity'),
      body: user == null
          ? EmptyView(
              message: 'Sign in to see your activity',
              subtitle: 'Your saved and liked articles and videos appear here.',
              actionLabel: 'Sign in',
              onAction: () => context.push('/login'),
            )
          : activity.when(
              loading: () => const LoadingView(),
              error: (error, _) => ErrorView(
                message: '$error',
                onRetry: () => ref.invalidate(recentActivityProvider),
              ),
              data: (rows) {
                final items = rows
                    .where((row) => _filter == null || row['action'] == _filter)
                    .toList();
                return RefreshIndicator(
                  onRefresh: () async {
                    try {
                      await ref
                          .refresh(recentActivityProvider.future)
                          .then<void>((_) {});
                    } catch (_) {
                      // The activity view handles the failure.
                    }
                  },
                  child: ListView.separated(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: const EdgeInsets.fromLTRB(16, 12, 16, 32),
                    itemCount: items.isEmpty ? 2 : items.length + 1,
                    separatorBuilder: (_, _) => const SizedBox(height: 9),
                    itemBuilder: (context, index) {
                      if (index == 0) {
                        return Wrap(
                          spacing: 8,
                          children: [
                            for (final (value, label) in [
                              (null, 'All'),
                              ('saved', 'Saved'),
                              ('liked', 'Liked'),
                            ])
                              ChoiceChip(
                                selected: _filter == value,
                                label: Text(label),
                                onSelected: (_) =>
                                    setState(() => _filter = value),
                              ),
                          ],
                        );
                      }
                      if (items.isEmpty) {
                        return const EmptyView(
                          message: 'No activity here yet',
                          subtitle: 'Save or like an article or video to find it here again.',
                        );
                      }
                      final row = items[index - 1];
                      final short = row['type'] == 'short';
                      final saved = row['action'] == 'saved';
                      final date = DateTime.tryParse(
                        row['createdAt'] as String? ?? '',
                      )?.toLocal();
                      final target = short
                          ? '/shorts/video/${Uri.encodeComponent(row['id'] as String)}'
                          : '/article/${Uri.encodeComponent(row['slug'] as String)}';
                      return DesignCard(
                        padding: EdgeInsets.zero,
                        onTap: () => context.push(target),
                        child: ListTile(
                          leading: Icon(
                            saved
                                ? Icons.bookmark_rounded
                                : Icons.favorite_rounded,
                          ),
                          title: Text(row['title'] as String? ?? 'Untitled'),
                          subtitle: Text(
                            [
                              saved ? 'Saved' : 'Liked',
                              short ? 'Video' : 'Article',
                              if (date != null) DateFormat.yMMMd().format(date),
                            ].join(' · '),
                          ),
                          trailing: const Icon(Icons.chevron_right_rounded),
                        ),
                      );
                    },
                  ),
                );
              },
            ),
    );
  }
}
