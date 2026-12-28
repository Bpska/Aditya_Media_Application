import '../../core/config/app_language.dart';
import '../../core/config/env.dart';
import '../../core/theme/stitch_icons.dart';

import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:intl/intl.dart';

import '../../core/theme/app_colors.dart';
import '../../data/models/engagement_model.dart';
import '../../providers/engagement_provider.dart';
import '../../widgets/design_widgets.dart';
import '../../widgets/async_views.dart';
import '../../widgets/share_text.dart';

class EventCalendarScreen extends ConsumerStatefulWidget {
  const EventCalendarScreen({super.key});
  @override
  ConsumerState<EventCalendarScreen> createState() =>
      _EventCalendarScreenState();
}

class _EventCalendarScreenState extends ConsumerState<EventCalendarScreen> {
  String _selectedCategory = 'All';
  String _selectedDistrict = 'All';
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

  (IconData, Color) _categoryStyle(String category) {
    final lower = category.toLowerCase();
    if (lower.contains('jatra')) return (Icons.theater_comedy_outlined, AppColors.brown);
    if (lower.contains('audition') || lower.contains('casting')) {
      return (Icons.movie_creation_outlined, const Color(0xFF0B46A8));
    }
    if (lower.contains('health') || lower.contains('medical')) {
      return (Icons.medical_services_outlined, AppColors.success);
    }
    if (lower.contains('festival') || lower.contains('mela')) {
      return (Icons.celebration_outlined, AppColors.amber);
    }
    return (Icons.event_available_outlined, AppColors.crimson);
  }

  (String, Color) _statusBadge(JatraEventModel e) {
    final now = DateTime.now();
    final start = e.startsAt.toLocal();
    final end = e.endsAt?.toLocal();
    if (end != null && now.isAfter(start) && now.isBefore(end)) {
      return ('LIVE NOW', AppColors.success);
    }
    if (DateUtils.isSameDay(start, now)) {
      return ('TODAY', AppColors.amber);
    }
    if (DateUtils.isSameDay(start, now.add(const Duration(days: 1)))) {
      return ('TOMORROW', const Color(0xFF0B46A8));
    }
    return ('UPCOMING', AppColors.brown);
  }

  void _shareEvent(JatraEventModel e) {
    final when = DateFormat('EEE, dd MMM yyyy · h:mm a').format(e.startsAt.toLocal());
    final place = [e.venue, e.district]
        .where((v) => v != null && v.trim().isNotEmpty)
        .join(', ');
    final lines = [
      '🎭 ${e.title} (${e.category})',
      '📅 $when',
      if (place.isNotEmpty) '📍 $place',
      if (e.description != null && e.description!.trim().isNotEmpty)
        '\n${e.description!.trim()}',
      '\nDiscover more on Aditya Media: ${Env.websiteBaseUrl}/events',
    ];
    shareText(context, lines.join('\n'), title: e.title);
  }

  void _openDetails(JatraEventModel e) {
    final t = Theme.of(context).textTheme;
    final start = e.startsAt.toLocal();
    final end = e.endsAt?.toLocal();
    final place = [e.venue, e.district]
        .where((v) => v != null && v.trim().isNotEmpty)
        .join(', ');
    final saved = _reminders.contains(e.id);
    final (catIcon, catColor) = _categoryStyle(e.category);

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (sheetCtx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(22, 6, 22, 24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: catColor.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(catIcon, size: 14, color: catColor),
                    const SizedBox(width: 5),
                    Text(
                      e.category,
                      style: t.labelSmall?.copyWith(
                        color: catColor,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 10),
              Text(
                e.title,
                style: t.headlineSmall?.copyWith(fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  const Icon(Icons.schedule_rounded, size: 17, color: AppColors.amber),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      end != null
                          ? '${DateFormat('EEE, dd MMM yyyy · h:mm a').format(start)} – ${DateFormat('h:mm a').format(end)}'
                          : DateFormat('EEE, dd MMM yyyy · h:mm a').format(start),
                      style: t.bodyMedium?.copyWith(fontWeight: FontWeight.w600),
                    ),
                  ),
                ],
              ),
              if (place.isNotEmpty) ...[
                const SizedBox(height: 8),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Icon(Icons.location_on_outlined, size: 17, color: AppColors.crimson),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        place,
                        style: t.bodyMedium?.copyWith(color: AppColors.muted),
                      ),
                    ),
                  ],
                ),
              ],
              if (e.description != null && e.description!.trim().isNotEmpty) ...[
                const SizedBox(height: 14),
                Text(
                  e.description!.trim(),
                  style: t.bodyMedium?.copyWith(height: 1.5),
                ),
              ],
              const SizedBox(height: 20),
              Row(
                children: [
                  Expanded(
                    child: DesignButton(
                      saved ? 'Reminder Saved' : 'Save Reminder',
                      onPressed: () {
                        Navigator.of(sheetCtx).pop();
                        _toggle(e.id);
                      },
                    ),
                  ),
                  const SizedBox(width: 10),
                  OutlinedButton.icon(
                    onPressed: () {
                      Navigator.of(sheetCtx).pop();
                      _shareEvent(e);
                    },
                    icon: const Icon(Icons.share_outlined, size: 18),
                    label: const Text('Share'),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final events = ref.watch(upcomingEventsProvider);
    final t = Theme.of(context).textTheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final allEvents = events.asData?.value ?? const <JatraEventModel>[];
    final categories = <String>{
      'All',
      'Jatra Event',
      for (final e in allEvents)
        if (e.category.trim().isNotEmpty) e.category.trim(),
    }.toList();

    final districts = <String>{
      'All',
      for (final e in allEvents)
        if (e.district != null && e.district!.trim().isNotEmpty)
          e.district!.trim(),
    }.toList();

    final activeDistrict =
        districts.contains(_selectedDistrict) ? _selectedDistrict : 'All';
    final activeCategory =
        categories.contains(_selectedCategory) ? _selectedCategory : 'All';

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
                        child: Text('Tap Save Reminder on any event to bookmark it.'),
                      ),
                  ],
                ),
              ),
            ),
            icon: Badge.count(
              count: _reminders.length,
              isLabelVisible: _reminders.isNotEmpty,
              child: const Icon(StitchIcons.notifications_active),
            ),
          ),
        ],
      ),
      body: Column(
        children: [
          // Event Category filter chips
          SizedBox(
            height: 48,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 4),
              itemCount: categories.length,
              separatorBuilder: (_, _) => const SizedBox(width: 8),
              itemBuilder: (_, idx) {
                final cat = categories[idx];
                final active = activeCategory == cat;
                return ChoiceChip(
                  label: Text(cat),
                  selected: active,
                  onSelected: (_) => setState(() => _selectedCategory = cat),
                );
              },
            ),
          ),
          // Dynamic District filter chips (auto-built from actual events)
          if (districts.length > 1)
            SizedBox(
              height: 44,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.fromLTRB(16, 4, 16, 8),
                itemCount: districts.length,
                separatorBuilder: (_, _) => const SizedBox(width: 8),
                itemBuilder: (_, idx) {
                  final dist = districts[idx];
                  final active = activeDistrict == dist;
                  return FilterChip(
                    avatar: dist == 'All'
                        ? null
                        : const Icon(Icons.location_on_outlined, size: 14),
                    label: Text(dist),
                    selected: active,
                    onSelected: (_) => setState(() => _selectedDistrict = dist),
                  );
                },
              ),
            )
          else
            const SizedBox(height: 8),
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
                      activeCategory == 'All' ||
                      e.category.toLowerCase() == activeCategory.toLowerCase();
                  final distOk =
                      activeDistrict == 'All' ||
                      (e.district?.trim().toLowerCase() ?? '') ==
                          activeDistrict.toLowerCase();
                  return catOk && distOk;
                }).toList();

                if (list.isEmpty) {
                  return RefreshIndicator(
                    onRefresh: () async {
                      ref.invalidate(upcomingEventsProvider);
                      await ref.read(upcomingEventsProvider.future);
                    },
                    child: ListView(
                      physics: const AlwaysScrollableScrollPhysics(),
                      children: [
                        const SizedBox(height: 64),
                        DesignEmpty(
                          'No upcoming events here',
                          'New Jatra & community events will be announced soon.',
                          icon: StitchIcons.event_busy,
                          action: DesignButton(
                            'Show All Events',
                            onPressed: () {
                              setState(() {
                                _selectedCategory = 'All';
                                _selectedDistrict = 'All';
                              });
                              ref.invalidate(upcomingEventsProvider);
                            },
                          ),
                        ),
                      ],
                    ),
                  );
                }

                return RefreshIndicator(
                  onRefresh: () async {
                    ref.invalidate(upcomingEventsProvider);
                    await ref.read(upcomingEventsProvider.future);
                  },
                  child: ListView.separated(
                    key: const PageStorageKey<String>('events_calendar_scroll'),
                    physics: const AlwaysScrollableScrollPhysics(
                      parent: BouncingScrollPhysics(),
                    ),
                    padding: const EdgeInsets.fromLTRB(16, 4, 16, 112),
                    itemCount: list.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 14),
                    itemBuilder: (_, idx) {
                      final e = list[idx];
                      final start = e.startsAt.toLocal();
                      final end = e.endsAt?.toLocal();
                      final saved = _reminders.contains(e.id);
                      final (catIcon, catColor) = _categoryStyle(e.category);
                      final (statusLabel, statusColor) = _statusBadge(e);
                      final place = [e.venue, e.district]
                          .where((v) => v != null && v.trim().isNotEmpty)
                          .join(', ');
                      final timeText = end != null
                          ? '${DateFormat('h:mm a').format(start)} – ${DateFormat('h:mm a').format(end)}'
                          : DateFormat('h:mm a').format(start);

                      return DesignCard(
                        padding: EdgeInsets.zero,
                        onTap: () => _openDetails(e),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            // Top Accent Strip + Status & Category Badges
                            Container(
                              padding: const EdgeInsets.fromLTRB(14, 10, 14, 10),
                              decoration: BoxDecoration(
                                color: isDark
                                    ? catColor.withValues(alpha: 0.16)
                                    : catColor.withValues(alpha: 0.07),
                                borderRadius: const BorderRadius.vertical(
                                  top: Radius.circular(18),
                                ),
                              ),
                              child: Row(
                                children: [
                                  Icon(catIcon, size: 15, color: catColor),
                                  const SizedBox(width: 6),
                                  Expanded(
                                    child: Text(
                                      e.category,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: t.labelSmall?.copyWith(
                                        color: catColor,
                                        fontWeight: FontWeight.w800,
                                        letterSpacing: 0.3,
                                      ),
                                    ),
                                  ),
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 8,
                                      vertical: 3,
                                    ),
                                    decoration: BoxDecoration(
                                      color: statusColor.withValues(alpha: 0.14),
                                      borderRadius: BorderRadius.circular(999),
                                    ),
                                    child: Text(
                                      statusLabel,
                                      style: t.labelSmall?.copyWith(
                                        color: statusColor,
                                        fontWeight: FontWeight.w800,
                                        fontSize: 10,
                                        letterSpacing: 0.4,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),

                            // Main Ticket Body
                            Padding(
                              padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
                              child: Row(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  // Gradient Date Block
                                  Container(
                                    width: 60,
                                    padding: const EdgeInsets.symmetric(
                                      vertical: 10,
                                    ),
                                    decoration: BoxDecoration(
                                      gradient: const LinearGradient(
                                        begin: Alignment.topLeft,
                                        end: Alignment.bottomRight,
                                        colors: [
                                          AppColors.brown,
                                          Color(0xFF0045A5),
                                        ],
                                      ),
                                      borderRadius: BorderRadius.circular(14),
                                      boxShadow: [
                                        BoxShadow(
                                          color: AppColors.brown.withValues(
                                            alpha: 0.22,
                                          ),
                                          blurRadius: 10,
                                          offset: const Offset(0, 4),
                                        ),
                                      ],
                                    ),
                                    child: Column(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Text(
                                          DateFormat('MMM')
                                              .format(start)
                                              .toUpperCase(),
                                          style: t.labelSmall?.copyWith(
                                            color: AppColors.amber,
                                            fontWeight: FontWeight.w800,
                                            fontSize: 10.5,
                                            letterSpacing: 0.6,
                                          ),
                                        ),
                                        const SizedBox(height: 1),
                                        Text(
                                          DateFormat('dd').format(start),
                                          style: t.headlineSmall?.copyWith(
                                            color: Colors.white,
                                            fontWeight: FontWeight.w900,
                                            height: 1.05,
                                          ),
                                        ),
                                        const SizedBox(height: 1),
                                        Text(
                                          DateFormat('EEE')
                                              .format(start)
                                              .toUpperCase(),
                                          style: t.labelSmall?.copyWith(
                                            color: Colors.white.withValues(
                                              alpha: 0.8,
                                            ),
                                            fontSize: 9.5,
                                            fontWeight: FontWeight.w600,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                  const SizedBox(width: 14),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          e.title,
                                          style: t.titleMedium?.copyWith(
                                            fontWeight: FontWeight.w800,
                                            height: 1.25,
                                          ),
                                        ),
                                        const SizedBox(height: 6),
                                        Row(
                                          children: [
                                            const Icon(
                                              Icons.schedule_rounded,
                                              size: 14,
                                              color: AppColors.amber,
                                            ),
                                            const SizedBox(width: 5),
                                            Expanded(
                                              child: Text(
                                                timeText,
                                                style: t.bodySmall?.copyWith(
                                                  fontWeight: FontWeight.w600,
                                                  color: isDark
                                                      ? Colors.white70
                                                      : AppColors.ink,
                                                ),
                                              ),
                                            ),
                                          ],
                                        ),
                                        if (place.isNotEmpty) ...[
                                          const SizedBox(height: 4),
                                          Row(
                                            crossAxisAlignment:
                                                CrossAxisAlignment.start,
                                            children: [
                                              const Icon(
                                                Icons.location_on_outlined,
                                                size: 14,
                                                color: AppColors.crimson,
                                              ),
                                              const SizedBox(width: 5),
                                              Expanded(
                                                child: Text(
                                                  place,
                                                  maxLines: 2,
                                                  overflow:
                                                      TextOverflow.ellipsis,
                                                  style: t.bodySmall?.copyWith(
                                                    color: AppColors.muted,
                                                  ),
                                                ),
                                              ),
                                            ],
                                          ),
                                        ],
                                        if (e.description != null &&
                                            e.description!
                                                .trim()
                                                .isNotEmpty) ...[
                                          const SizedBox(height: 6),
                                          Text(
                                            e.description!.trim(),
                                            maxLines: 2,
                                            overflow: TextOverflow.ellipsis,
                                            style: t.bodySmall?.copyWith(
                                              color: AppColors.muted,
                                              height: 1.35,
                                            ),
                                          ),
                                        ],
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                            ),

                            // Bottom Action Bar
                            const Divider(height: 1, color: AppColors.outline),
                            Padding(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 10,
                                vertical: 6,
                              ),
                              child: Row(
                                children: [
                                  TextButton.icon(
                                    style: TextButton.styleFrom(
                                      visualDensity: VisualDensity.compact,
                                      foregroundColor: saved
                                          ? AppColors.amber
                                          : AppColors.brown,
                                    ),
                                    onPressed: () => _toggle(e.id),
                                    icon: Icon(
                                      saved
                                          ? StitchIcons.notifications_active
                                          : StitchIcons.notifications_outlined,
                                      size: 17,
                                    ),
                                    label: Text(
                                      saved ? 'Saved' : 'Remind Me',
                                      style: t.labelSmall?.copyWith(
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                  ),
                                  const Spacer(),
                                  TextButton.icon(
                                    style: TextButton.styleFrom(
                                      visualDensity: VisualDensity.compact,
                                      foregroundColor: AppColors.muted,
                                    ),
                                    onPressed: () => _shareEvent(e),
                                    icon: const Icon(
                                      Icons.share_outlined,
                                      size: 16,
                                    ),
                                    label: Text(
                                      'Share',
                                      style: t.labelSmall?.copyWith(
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      );
                    },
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
