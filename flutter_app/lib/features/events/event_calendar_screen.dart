import '../../core/theme/stitch_icons.dart';

import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:intl/intl.dart';

import '../../core/theme/app_colors.dart';
import '../../providers/engagement_provider.dart';
import '../../widgets/design_widgets.dart';
import '../../widgets/async_views.dart';

class EventCalendarScreen extends ConsumerStatefulWidget {
  const EventCalendarScreen({super.key});
  @override
  ConsumerState<EventCalendarScreen> createState() =>
      _EventCalendarScreenState();
}

class _EventCalendarScreenState extends ConsumerState<EventCalendarScreen> {
  int _filter = 0;
  Set<String> _reminders = {};
  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final p = await SharedPreferences.getInstance();
    if (mounted) {
      setState(
        () => _reminders = (p.getStringList('saved_event_reminders') ?? [])
            .toSet(),
      );
    }
  }

  Future<void> _toggle(String id) async {
    setState(() {
      if (!_reminders.add(id)) _reminders.remove(id);
    });
    final p = await SharedPreferences.getInstance();
    await p.setStringList('saved_event_reminders', _reminders.toList());
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            _reminders.contains(id)
                ? 'Show saved to your reminders.'
                : 'Show removed from reminders.',
          ),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final events = ref.watch(upcomingEventsProvider);
    final t = Theme.of(context).textTheme;
    final districts = ['All', 'Cuttack', 'Puri', 'Bhubaneswar'];
    return Scaffold(
      appBar: DesignHeader(
        'Jatra Event Calendar',
        actions: [
          IconButton(
            tooltip: 'Show saved events',
            onPressed: () => showModalBottomSheet(
              context: context,
              showDragHandle: true,
              builder: (c) => SafeArea(
                child: ListView(
                  shrinkWrap: true,
                  padding: const EdgeInsets.all(24),
                  children: [
                    Text('Saved Shows', style: t.headlineSmall),
                    for (final e in events.asData?.value ?? [])
                      if (_reminders.contains(e.id))
                        ListTile(
                          title: Text(e.title),
                          subtitle: Text(
                            DateFormat('MMM d, h:mm a')
                                .format(e.startsAt.toLocal()),
                          ),
                        ),
                    if (_reminders.isEmpty)
                      const Padding(
                        padding: EdgeInsets.all(16),
                        child: Text('Tap the bell beside a show to save it.'),
                      ),
                  ],
                ),
              ),
            ),
            icon: const Icon(StitchIcons.tune),
          ),
        ],
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: DesignTabs(
              labels: districts,
              selected: _filter,
              onSelected: (i) => setState(() => _filter = i),
            ),
          ),
          Expanded(
            child: events.when(
              loading: () => const LoadingView(),
              error: (e, _) => ErrorView(
                message: e.toString(),
                onRetry: () => ref.invalidate(upcomingEventsProvider),
              ),
              data: (all) {
                final list = all
                    .where(
                      (e) =>
                          _filter == 0 ||
                          e.district?.toLowerCase() ==
                              districts[_filter].toLowerCase(),
                    )
                    .toList();
                if (list.isEmpty) {
                  return DesignEmpty(
                    'No upcoming shows here',
                    'New stage schedules for this district will be announced soon.',
                    icon: StitchIcons.event_busy,
                    action: DesignButton(
                      'Show All Districts',
                      onPressed: () => setState(() => _filter = 0),
                    ),
                  );
                }
                return RefreshIndicator(
                  onRefresh: () async {
                    ref.invalidate(upcomingEventsProvider);
                    await ref.read(upcomingEventsProvider.future);
                  },
                  child: ListView(
                    padding: const EdgeInsets.fromLTRB(16, 0, 16, 112),
                    children: [
                      for (final e in list) ...[
                        DesignCard(
                          padding: const EdgeInsets.all(12),
                          child: Row(
                            children: [
                              Container(
                                width: 56,
                                height: 64,
                                decoration: BoxDecoration(
                                  color: AppColors.brown,
                                  borderRadius: BorderRadius.circular(16),
                                ),
                                child: Column(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    Text(
                                      DateFormat('MMM')
                                          .format(e.startsAt)
                                          .toUpperCase(),
                                      style: t.labelSmall?.copyWith(
                                        color: AppColors.amber,
                                      ),
                                    ),
                                    Text(
                                      DateFormat('dd').format(e.startsAt),
                                      style: t.headlineSmall?.copyWith(
                                        color: Colors.white,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(e.title, style: t.titleMedium),
                                    const SizedBox(height: 2),
                                    Text(
                                      '${e.venue ?? e.district ?? ''} · ${DateFormat('h:mm a').format(e.startsAt.toLocal())}',
                                      style: t.bodySmall,
                                    ),
                                  ],
                                ),
                              ),
                              IconButton(
                                tooltip: 'Save show reminder',
                                style: IconButton.styleFrom(
                                  backgroundColor: AppColors.n50,
                                  foregroundColor: AppColors.muted,
                                  minimumSize: const Size(36, 36),
                                  maximumSize: const Size(36, 36),
                                  padding: EdgeInsets.zero,
                                  tapTargetSize:
                                      MaterialTapTargetSize.shrinkWrap,
                                ),
                                onPressed: () => _toggle(e.id),
                                icon: Icon(
                                  _reminders.contains(e.id)
                                      ? StitchIcons.notifications_active
                                      : StitchIcons.notifications_outlined,
                                  color: _reminders.contains(e.id)
                                      ? AppColors.amber
                                      : AppColors.muted,
                                  size: 20,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 12),
                      ],
                    ],
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}
