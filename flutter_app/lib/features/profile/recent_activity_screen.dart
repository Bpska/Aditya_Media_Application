import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/theme/app_colors.dart';
import '../../providers/auth_controller.dart';
import '../../providers/recent_activity_provider.dart';
import '../../widgets/async_views.dart';
import '../../widgets/design_widgets.dart';
import '../discover/discover_screens.dart' show castingMineProvider;

class RecentActivityScreen extends ConsumerStatefulWidget {
  const RecentActivityScreen({super.key});

  @override
  ConsumerState<RecentActivityScreen> createState() =>
      _RecentActivityScreenState();
}

class _RecentActivityScreenState extends ConsumerState<RecentActivityScreen> {
  String? _filter;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted && ref.read(authControllerProvider).user != null) {
        ref.invalidate(castingMineProvider);
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(authControllerProvider.select((s) => s.user));
    final activity = ref.watch(recentActivityProvider);
    final castingMine = ref.watch(castingMineProvider);
    final applications =
        (castingMine.asData?.value['applications'] as List?) ?? const [];
    final savedAuditions =
        (castingMine.asData?.value['saved'] as List?) ?? const [];

    return Scaffold(
      appBar: const DesignHeader('Recent Activity'),
      body: user == null
          ? EmptyView(
              message: 'Sign in to see your activity',
              subtitle:
                  'Your applied auditions, saved opportunities, and liked items appear here.',
              actionLabel: 'Sign in',
              onAction: () => context.push('/login'),
            )
          : activity.when(
              loading: () => const LoadingView(),
              error: (error, _) => ErrorView(
                message: '$error',
                onRetry: () {
                  ref.invalidate(recentActivityProvider);
                  ref.invalidate(castingMineProvider);
                },
              ),
              data: (rows) {
                final auditionRows = <Map<String, dynamic>>[
                  for (final raw in applications)
                    if (raw is Map<String, dynamic>)
                      {
                        'type': 'audition',
                        'action': 'applied',
                        'id': (raw['opportunityId'] ?? raw['id'])?.toString() ?? '',
                        'title':
                            ((raw['opportunity'] as Map?)?['title'] as String?) ??
                            'Acting Audition',
                        'location':
                            ((raw['opportunity'] as Map?)?['location'] as String?) ??
                            '',
                        'serialNumber': (raw['serialNumber'] as String?) ?? '',
                        'status': (raw['status'] as String?) ?? 'submitted',
                        'createdAt': raw['createdAt']?.toString() ?? '',
                      },
                  for (final raw in savedAuditions)
                    if (raw is Map<String, dynamic>)
                      {
                        'type': 'audition',
                        'action': 'saved',
                        'id': (raw['opportunityId'] ??
                                (raw['opportunity'] as Map?)?['id'])
                            ?.toString() ??
                            '',
                        'title':
                            ((raw['opportunity'] as Map?)?['title'] as String?) ??
                            'Acting Audition',
                        'location':
                            ((raw['opportunity'] as Map?)?['location'] as String?) ??
                            '',
                        'createdAt':
                            ((raw['opportunity'] as Map?)?['deadline'] as String?) ??
                            '',
                      },
                ];

                final combined = [...auditionRows, ...rows];
                final items = combined.where((row) {
                  if (_filter == null) return true;
                  if (_filter == 'applied') return row['action'] == 'applied';
                  return row['action'] == _filter;
                }).toList();

                return RefreshIndicator(
                  onRefresh: () async {
                    ref.invalidate(castingMineProvider);
                    try {
                      await Future.wait([
                        ref
                            .refresh(recentActivityProvider.future)
                            .then<void>((_) {}),
                        ref
                            .read(castingMineProvider.future)
                            .then<void>((_) {})
                            .catchError((_) {}),
                      ]);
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
                        return Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            DesignCard(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 14,
                                vertical: 10,
                              ),
                              child: Row(
                                children: [
                                  const Icon(
                                    Icons.movie_creation_outlined,
                                    size: 18,
                                    color: AppColors.brown,
                                  ),
                                  const SizedBox(width: 8),
                                  Expanded(
                                    child: Text(
                                      'Auditions Applied: ${applications.length} · Saved: ${savedAuditions.length}',
                                      style: Theme.of(context)
                                          .textTheme
                                          .labelLarge
                                          ?.copyWith(
                                            fontWeight: FontWeight.w700,
                                            color: AppColors.brown,
                                          ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(height: 10),
                            Wrap(
                              spacing: 8,
                              children: [
                                for (final (value, label) in [
                                  (null, 'All'),
                                  ('applied', 'Applied (${applications.length})'),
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
                            ),
                          ],
                        );
                      }
                      if (items.isEmpty) {
                        return const EmptyView(
                          message: 'No activity here yet',
                          subtitle:
                              'Apply for auditions or save/like items to find them here.',
                        );
                      }
                      final row = items[index - 1];
                      final isAudition = row['type'] == 'audition';
                      final isApplied = row['action'] == 'applied';
                      final short = row['type'] == 'short';
                      final saved = row['action'] == 'saved';
                      final date = DateTime.tryParse(
                        row['createdAt'] as String? ?? '',
                      )?.toLocal();

                      if (isAudition) {
                        final serial =
                            (row['serialNumber'] as String?)?.trim() ?? '';
                        final loc = (row['location'] as String?)?.trim() ?? '';
                        final status = (row['status'] as String?)?.trim() ?? '';
                        return DesignCard(
                          padding: EdgeInsets.zero,
                          onTap: () => context.push('/opportunities'),
                          child: ListTile(
                            leading: Icon(
                              isApplied
                                  ? Icons.movie_creation_outlined
                                  : Icons.bookmark_rounded,
                              color: isApplied
                                  ? AppColors.brown
                                  : AppColors.amber,
                            ),
                            title: Text(
                              row['title'] as String? ?? 'Acting Audition',
                              style: const TextStyle(fontWeight: FontWeight.w700),
                            ),
                            subtitle: Text(
                              [
                                isApplied
                                    ? 'Applied${status.isNotEmpty ? ' ($status)' : ''}'
                                    : 'Saved Audition',
                                if (serial.isNotEmpty) serial,
                                if (loc.isNotEmpty) loc,
                                if (date != null)
                                  DateFormat('dd MMM yyyy').format(date),
                              ].join(' · '),
                            ),
                            trailing: const Icon(Icons.chevron_right_rounded),
                          ),
                        );
                      }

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
