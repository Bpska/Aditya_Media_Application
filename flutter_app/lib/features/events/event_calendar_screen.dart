import '../../core/config/app_language.dart';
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
  String _selectedCategory = 'All';
  int _districtFilter = 0;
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
                ? 'Event saved to your reminders.'
                : 'Event removed from reminders.',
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

    final allEvents = events.asData?.value ?? const [];
    final categories = <String>{
      'All',
      'Jatra Event',
      for (final e in allEvents)
        if (e.category.trim().isNotEmpty) e.category.trim(),
    }.toList();

    return Scaffold(
      appBar: DesignHeader(
        AppLanguage.text(context, 'Our Events'),
        subtitle: AppLanguage.text(context, 'Jatra & customized community events'),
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
                    Text('Saved Events', style: t.headlineSmall),
                    const SizedBox(height: 8),
                    for (final e in allEvents)
                      if (_reminders.contains(e.id))
                        ListTile(
                          contentPadding: EdgeInsets.zero,
                          title: Text(e.title),
                          subtitle: Text(
                            '${e.category} · ${DateFormat('MMM d, h:mm a').format(e.startsAt.toLocal())}',
                          ),
                        ),
                    if (_reminders.isEmpty)
                      const Padding(
                        padding: EdgeInsets.symmetric(vertical: 16),
                        child: Text('Tap the bell beside any event to save it.'),
                      ),
                  ],
                ),
              ),
            ),
            icon: const Icon(StitchIcons.notifications_active),
          ),
        ],
      ),
      body: Column(
        children: [
          // Event Category filter chips (All, Jatra Event, + Custom Event categories)
          SizedBox(
            height: 48,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 4),
              itemCount: categories.length,
              separatorBuilder: (_, _) => const SizedBox(width: 8),
              itemBuilder: (_, idx) {
                final cat = categories[idx];
                final active = _selectedCategory == cat;
                return ChoiceChip(
                  label: Text(cat),
                  selected: active,
                  onSelected: (_) => setState(() => _selectedCategory = cat),
                );
              },
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
            child: DesignTabs(
              labels: districts,
              selected: _districtFilter,
              onSelected: (i) => setState(() => _districtFilter = i),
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
                final list = all.where((e) {
                  final catOk =
                      _selectedCategory == 'All' ||
                      e.category.toLowerCase() ==
                          _selectedCategory.toLowerCase();
                  final distOk =
                      _districtFilter == 0 ||
                      e.district?.toLowerCase() ==
                          districts[_districtFilter].toLowerCase();
                  return catOk && distOk;
                }).toList();

                if (list.isEmpty) {
                  return DesignEmpty(
                    'No upcoming events here',
                    'New Jatra & community events will be announced soon.',
                    icon: StitchIcons.event_busy,
                    action: DesignButton(
                      'Show All Events',
                      onPressed: () => setState(() {
                        _selectedCategory = 'All';
                        _districtFilter = 0;
                      }),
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
                          padding: const EdgeInsets.all(14),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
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
                                          .format(e.startsAt.toLocal())
                                          .toUpperCase(),
                                      style: t.labelSmall?.copyWith(
                                        color: AppColors.amber,
                                      ),
                                    ),
                                    Text(
                                      DateFormat('dd').format(
                                        e.startsAt.toLocal(),
                                      ),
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
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 8,
                                        vertical: 2,
                                      ),
                                      decoration: BoxDecoration(
                                        color: AppColors.amber.withValues(
                                          alpha: 0.14,
                                        ),
                                        borderRadius: BorderRadius.circular(99),
                                      ),
                                      child: Text(
                                        e.category,
                                        style: t.labelSmall?.copyWith(
                                          color: AppColors.brown,
                                          fontWeight: FontWeight.w700,
                                          fontSize: 10.5,
                                        ),
                                      ),
                                    ),
                                    const SizedBox(height: 5),
                                    Text(
                                      e.title,
                                      style: t.titleMedium?.copyWith(
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      '${[e.venue, e.district].where((v) => v != null && v.trim().isNotEmpty).join(', ')} · ${DateFormat('h:mm a').format(e.startsAt.toLocal())}',
                                      style: t.bodySmall?.copyWith(
                                        color: AppColors.muted,
                                      ),
                                    ),
                                    if (e.description != null &&
                                        e.description!.trim().isNotEmpty) ...[
                                      const SizedBox(height: 6),
                                      Text(
                                        e.description!.trim(),
                                        maxLines: 3,
                                        overflow: TextOverflow.ellipsis,
                                        style: t.bodySmall,
                                      ),
                                    ],
                                  ],
                                ),
                              ),
                              IconButton(
                                tooltip: 'Save event reminder',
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
