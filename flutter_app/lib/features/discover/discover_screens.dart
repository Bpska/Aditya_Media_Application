import '../../core/theme/stitch_icons.dart';
import '../../data/models/article_model.dart';

import 'package:dio/dio.dart';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';

import '../../core/theme/app_colors.dart';
import '../../core/network/dio_client.dart';
import '../../providers/app_providers.dart';
import '../../providers/auth_controller.dart';
import '../../providers/content_feed_provider.dart';
import '../../widgets/design_widgets.dart';

class _Opportunity {
  const _Opportunity(this.data);
  final Map<String, dynamic> data;

  String get id => data['id'] as String;
  String get title => data['title'] as String;
  String get type => data['type'] as String;
  String get location => data['location'] as String;
  DateTime get deadline => DateTime.parse(data['deadline'] as String);
  String get subtitle =>
      '$location · ${DateFormat.MMMd().format(deadline.toLocal())}';
}

final _castingPage = FutureProvider.autoDispose
    .family<Map<String, dynamic>, (int, int)>((ref, args) async {
      final response = await ref
          .watch(dioClientProvider)
          .dio
          .get(
            '/opportunities',
            queryParameters: {
              'page': args.$2,
              'limit': 20,
              if (args.$1 == 1) 'type': 'audition',
              if (args.$1 == 2) 'type': 'casting',
            },
            options: Options(
              headers: const {'no-auth': true},
              receiveTimeout: const Duration(seconds: 10),
            ),
          );
      final data = DioClient.unwrap(response);
      if (data is Map<String, dynamic>) return data;
      return const {'items': [], 'totalPages': 0, 'auditionsOpen': true};
    });

final castingMineProvider = FutureProvider<Map<String, dynamic>>((
  ref,
) async {
  final auth = ref.watch(authControllerProvider);
  if (auth.user == null) {
    return const {'saved': [], 'applications': []};
  }
  final response = await ref
      .watch(dioClientProvider)
      .dio
      .get(
        '/opportunities/mine',
        options: Options(receiveTimeout: const Duration(seconds: 12)),
      );
  final data = DioClient.unwrap(response);
  if (data is Map<String, dynamic>) return data;
  return const {'saved': [], 'applications': []};
});

class OpportunitiesScreen extends ConsumerStatefulWidget {
  const OpportunitiesScreen({super.key});
  @override
  ConsumerState<OpportunitiesScreen> createState() =>
      _OpportunitiesScreenState();
}

class _OpportunitiesScreenState extends ConsumerState<OpportunitiesScreen> {
  int _filter = 1;
  int _page = 1;
  final Set<String> _busySaveIds = {};

  void _invalidate() {
    ref.invalidate(castingMineProvider);
    ref.invalidate(_castingPage((_filter, _page)));
  }

  Future<void> _refresh() async {
    _invalidate();
    try {
      await Future.wait([
        ref
            .read(castingMineProvider.future)
            .catchError((_) => const {'saved': [], 'applications': []}),
        if (_filter < 3)
          ref
              .read(_castingPage((_filter, _page)).future)
              .catchError((_) => const {'items': [], 'totalPages': 0}),
      ]).timeout(const Duration(seconds: 10));
    } catch (_) {
      // Always complete RefreshIndicator cleanly; errors render with Retry.
    }
  }

  void _select(int filter) => setState(() {
    _filter = filter;
    _page = 1;
  });

  Future<void> _change(
    _Opportunity row,
    String action, {
    String? statement,
  }) async {
    if (ref.read(authControllerProvider).user == null) {
      context.push('/login');
      return;
    }
    if ((action == 'save' || action == 'remove') &&
        _busySaveIds.contains(row.id)) {
      return;
    }
    if (action == 'save' || action == 'remove') {
      setState(() => _busySaveIds.add(row.id));
    }
    try {
      final client = ref.read(dioClientProvider).dio;
      final path = '/opportunities/${row.id}';
      switch (action) {
        case 'submit':
          await client.post(
            '$path/applications',
            data: {'statement': statement},
          );
        case 'save':
          await client.put('$path/save', data: const <String, dynamic>{});
        case 'remove':
          await client.delete('$path/save');
      }
      if (!mounted) return;
      ref.invalidate(castingMineProvider);
      try {
        await ref.read(castingMineProvider.future);
      } catch (_) {}
      if (!mounted) return;
      if (action == 'submit') {
        _message('Application submitted');
      } else if (action == 'save') {
        _message('Audition saved! View it in Profile → My Auditions');
      } else if (action == 'remove') {
        _message('Removed from saved auditions');
      }
    } catch (error) {
      if (mounted) _message(DioClient.toApiException(error).message);
    } finally {
      if (mounted && (action == 'save' || action == 'remove')) {
        setState(() => _busySaveIds.remove(row.id));
      }
    }
  }

  void _message(String message) {
    ScaffoldMessenger.of(context)
        .showSnackBar(SnackBar(content: Text(message)));
  }

  Future<void> _apply(_Opportunity row) async {
    if (ref.read(authControllerProvider).status != AuthStatus.authenticated) {
      context.push('/login');
      return;
    }
    final submitted = await context.push<bool>(
      '/opportunities/${row.id}/apply',
      extra: {'title': row.title, 'location': row.location},
    );
    if (submitted == true && mounted) {
      ref.invalidate(castingMineProvider);
    }
  }

  void _details(
    _Opportunity row,
    bool saved,
    String? status,
  ) => showModalBottomSheet(
    context: context,
    showDragHandle: true,
    builder: (sheet) => SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(row.title, style: Theme.of(sheet).textTheme.headlineSmall),
            const SizedBox(height: 8),
            Text(row.subtitle),
            const SizedBox(height: 16),
            Text(row.data['description'] as String),
            const SizedBox(height: 10),
            Text('Eligibility: ${row.data['eligibility']}'),
            const SizedBox(height: 10),
            Text(
              'Deadline: ${DateFormat.yMMMd().add_jm().format(row.deadline.toLocal())}',
            ),
            const SizedBox(height: 16),
            if (status != null)
              Text('Application: $status')
            else if (row.deadline.isAfter(DateTime.now()))
              DesignButton(
                'Apply Now',
                onPressed: () {
                  Navigator.pop(sheet);
                  _apply(row);
                },
              )
            else
              const Text('Applications are closed'),
            const SizedBox(height: 8),
            DesignButton(
              saved ? 'Remove from Saved' : 'Save Opportunity',
              icon: StitchIcons.bookmark_outline,
              onPressed: () {
                Navigator.pop(sheet);
                _change(row, saved ? 'remove' : 'save');
              },
            ),
          ],
        ),
      ),
    ),
  );

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final mine = ref.watch(castingMineProvider);
    final page = _filter < 3 ? ref.watch(_castingPage((_filter, _page))) : null;
    final saved = mine.value?['saved'] as List? ?? const [];
    final applications = mine.value?['applications'] as List? ?? const [];
    final statuses = {
      for (final app in applications)
        app['opportunityId']: app['status'] as String,
    };
    final savedIds = {for (final row in saved) row['opportunityId']};
    final rows = _filter == 3
        ? [
            for (final row in saved)
              _Opportunity(row['opportunity'] as Map<String, dynamic>),
          ]
        : [
            for (final item in (page?.value?['items'] as List? ?? const []))
              _Opportunity(item as Map<String, dynamic>),
          ];
    final hasError = _filter == 3 ? mine.hasError : page!.hasError;
    final loading = _filter == 3 ? mine.isLoading : page!.isLoading;
    return Scaffold(
      appBar: DesignHeader(
        'Acting Opportunities',
        dark: true,
        actions: [
          IconButton(
            tooltip: 'Filter opportunities',
            onPressed: () => _select((_filter + 1) % 4),
            icon: const Icon(StitchIcons.tune),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _refresh,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          children: [
            Container(
              color: AppColors.brownDeep,
              padding: const EdgeInsets.all(16),
              child: Row(
                children: [
                  const CircleAvatar(
                    radius: 24,
                    backgroundColor: AppColors.brown,
                    child: Icon(
                      StitchIcons.emoji_events,
                      color: AppColors.amber,
                      size: 26,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Be a Part of Our Journey',
                          style: t.headlineSmall?.copyWith(
                            color: AppColors.amber,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'Verified film & web series auditions',
                          style: t.bodySmall?.copyWith(color: Colors.white70),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 24, 16, 48),
              child: Column(
                children: [
                  DesignTabs(
                    labels: const ['All', 'Auditions', 'Casting', 'Saved'],
                    selected: _filter,
                    onSelected: _select,
                  ),
                  const SizedBox(height: 16),
                  if (hasError)
                    DesignEmpty(
                      'Could not load opportunities',
                      DioClient.toApiException(
                        _filter == 3 ? mine.error! : page!.error!,
                      ).message,
                      action: DesignButton('Retry', onPressed: _refresh),
                    )
                  else if (loading && rows.isEmpty)
                    const Padding(
                      padding: EdgeInsets.symmetric(vertical: 48),
                      child: Center(child: CircularProgressIndicator()),
                    )
                  else if (rows.isEmpty)
                    DesignEmpty(
                      _filter == 3
                          ? 'No saved auditions yet'
                          : page?.value?['auditionsOpen'] == false
                          ? 'Auditions are currently closed'
                          : 'No open auditions',
                      _filter == 3
                          ? 'Opportunities you bookmark will appear here for quick access.'
                          : page?.value?['auditionsOpen'] == false
                          ? 'The admin has closed audition submissions. Check back when auditions open.'
                          : 'Check back for new audition calls.',
                      icon: StitchIcons.bookmark_border,
                      action: _filter == 0 || page?.value?['auditionsOpen'] == false
                          ? null
                          : DesignButton(
                              'Browse All Auditions',
                              onPressed: () => _select(0),
                            ),
                    ),
                  for (final (index, row) in rows.indexed) ...[
                    DesignCard(
                      padding: const EdgeInsets.all(12),
                      child: Row(
                        children: [
                          ClipRRect(
                            borderRadius: BorderRadius.circular(16),
                            child: row.data['imageUrl'] == null
                                ? DesignImage(
                                    'acting_opportunities',
                                    index % 3,
                                    width: 80,
                                    height: 80,
                                  )
                                : Image.network(
                                    row.data['imageUrl'] as String,
                                    width: 80,
                                    height: 80,
                                    fit: BoxFit.cover,
                                    errorBuilder: (_, _, _) => DesignImage(
                                      'acting_opportunities',
                                      index % 3,
                                      width: 80,
                                      height: 80,
                                    ),
                                  ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(row.title, style: t.titleMedium),
                                const SizedBox(height: 4),
                                Text(row.subtitle, style: t.bodySmall),
                                const SizedBox(height: 4),
                                if (statuses[row.id] case final status?)
                                  Text('Application: $status'),
                                Row(
                                  children: [
                                    Expanded(
                                      child: DesignButton(
                                        statuses.containsKey(row.id) ||
                                                row.deadline.isBefore(
                                                  DateTime.now(),
                                                )
                                            ? 'View details'
                                            : 'Apply Now',
                                        compact: true,
                                        color: AppColors.crimson,
                                        onPressed: () => _details(
                                          row,
                                          savedIds.contains(row.id),
                                          statuses[row.id],
                                        ),
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    IconButton(
                                      tooltip: savedIds.contains(row.id)
                                          ? 'Remove from saved'
                                          : 'Save opportunity',
                                      style: IconButton.styleFrom(
                                        backgroundColor:
                                            savedIds.contains(row.id)
                                            ? AppColors.amber.withValues(
                                                alpha: 0.16,
                                              )
                                            : AppColors.n50,
                                        minimumSize: const Size(38, 38),
                                        maximumSize: const Size(38, 38),
                                        padding: EdgeInsets.zero,
                                      ),
                                      onPressed: _busySaveIds.contains(row.id)
                                          ? null
                                          : () => _change(
                                              row,
                                              savedIds.contains(row.id)
                                                  ? 'remove'
                                                  : 'save',
                                            ),
                                      icon: _busySaveIds.contains(row.id)
                                          ? const SizedBox(
                                              width: 16,
                                              height: 16,
                                              child: CircularProgressIndicator(
                                                strokeWidth: 2,
                                              ),
                                            )
                                          : Icon(
                                              savedIds.contains(row.id)
                                                  ? Icons.bookmark_rounded
                                                  : StitchIcons.bookmark_outline,
                                              size: 20,
                                              color: savedIds.contains(row.id)
                                                  ? AppColors.amber
                                                  : AppColors.brown,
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
                    const SizedBox(height: 12),
                  ],
                  if (_filter < 3 &&
                      (_page > 1 ||
                          (page?.value?['totalPages'] as int? ?? 0) > _page))
                    Wrap(
                      spacing: 8,
                      children: [
                        if (_page > 1)
                          TextButton(
                            onPressed: () => setState(() => _page--),
                            child: const Text('Previous'),
                          ),
                        if ((page?.value?['totalPages'] as int? ?? 0) > _page)
                          TextButton(
                            onPressed: () => setState(() => _page++),
                            child: const Text('Next'),
                          ),
                      ],
                    ),
                  if (_filter == 3 && applications.isNotEmpty) ...[
                    const SizedBox(height: 14),
                    Row(
                      children: [
                        Text(
                          'My Applications',
                          style: t.titleLarge?.copyWith(
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: AppColors.brown.withValues(alpha: 0.1),
                            borderRadius: BorderRadius.circular(99),
                          ),
                          child: Text(
                            '${applications.length}',
                            style: t.labelSmall?.copyWith(
                              color: AppColors.brown,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    for (final rawRow in applications)
                      if (rawRow is Map<String, dynamic>) ...[
                        _AuditionApplicationPassCard(application: rawRow),
                        const SizedBox(height: 12),
                      ],
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _AuditionApplicationPassCard extends StatelessWidget {
  const _AuditionApplicationPassCard({required this.application});
  final Map<String, dynamic> application;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final opp = application['opportunity'] is Map<String, dynamic>
        ? application['opportunity'] as Map<String, dynamic>
        : const <String, dynamic>{};
    final title = (opp['title'] as String?)?.trim().isNotEmpty == true
        ? (opp['title'] as String).trim()
        : 'Acting Audition';
    final location = (opp['location'] as String?)?.trim() ?? '';
    final statusRaw = (application['status'] as String?)?.trim() ?? 'submitted';
    final serial = (application['serialNumber'] as String?)?.trim() ?? '';
    final statement = (application['statement'] as String?)?.trim() ?? '';
    final reviewerNote = (application['reviewerNote'] as String?)?.trim() ?? '';
    final createdAt = DateTime.tryParse(
      application['createdAt']?.toString() ?? '',
    )?.toLocal();

    final (statusLabel, statusBg, statusFg) = switch (statusRaw.toLowerCase()) {
      'selected' || 'approved' => (
        'Selected',
        const Color(0xFFDCFCE7),
        const Color(0xFF166534),
      ),
      'shortlisted' => (
        'Shortlisted',
        const Color(0xFFE0F2FE),
        const Color(0xFF075985),
      ),
      'rejected' => (
        'Not Selected',
        const Color(0xFFFEE2E2),
        const Color(0xFF991B1B),
      ),
      _ => (
        'Submitted',
        const Color(0xFFFEF3C7),
        const Color(0xFF92400E),
      ),
    };

    // Parse "Key: Value" lines from structured audition statement
    final details = <(String, String)>[];
    if (statement.isNotEmpty) {
      for (final rawLine in statement.split('\n')) {
        final line = rawLine.trim();
        if (line.isEmpty) continue;
        final colon = line.indexOf(':');
        if (colon > 0 && colon < 40) {
          final k = line.substring(0, colon).trim();
          final v = line.substring(colon + 1).trim();
          if (k.isNotEmpty && v.isNotEmpty) {
            details.add((k, v));
          }
        }
      }
    }

    return Container(
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surface,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppColors.outline),
        boxShadow: [
          BoxShadow(
            color: AppColors.brown.withValues(alpha: 0.08),
            blurRadius: 14,
            offset: const Offset(0, 5),
          ),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Official Audition Pass Header
          Container(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
            decoration: const BoxDecoration(
              gradient: LinearGradient(
                colors: [Color(0xFF001F54), Color(0xFF003B8E)],
              ),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'ADITYA MEDIA Â· AUDITION PASS',
                        style: t.labelSmall?.copyWith(
                          color: const Color(0xFF7DD3FC),
                          letterSpacing: 0.9,
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        title,
                        style: t.titleMedium?.copyWith(
                          color: Colors.white,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      if (location.isNotEmpty) ...[
                        const SizedBox(height: 3),
                        Row(
                          children: [
                            const Icon(
                              Icons.location_on_outlined,
                              size: 13,
                              color: Colors.white70,
                            ),
                            const SizedBox(width: 4),
                            Expanded(
                              child: Text(
                                location,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: t.bodySmall?.copyWith(
                                  color: Colors.white70,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 5,
                  ),
                  decoration: BoxDecoration(
                    color: statusBg,
                    borderRadius: BorderRadius.circular(99),
                  ),
                  child: Text(
                    statusLabel,
                    style: t.labelSmall?.copyWith(
                      color: statusFg,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ],
            ),
          ),

          // Serial Number Ticket Bar
          if (serial.isNotEmpty)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
              color: const Color(0xFFF0F7FF),
              child: Row(
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'SERIAL NUMBER',
                        style: t.labelSmall?.copyWith(
                          color: AppColors.muted,
                          fontSize: 10,
                          letterSpacing: 0.8,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        serial,
                        style: t.titleMedium?.copyWith(
                          fontFamily: 'monospace',
                          fontWeight: FontWeight.w900,
                          color: const Color(0xFF002970),
                          letterSpacing: 0.8,
                        ),
                      ),
                    ],
                  ),
                  const Spacer(),
                  IconButton.filledTonal(
                    tooltip: 'Copy Serial Number',
                    onPressed: () {
                      Clipboard.setData(ClipboardData(text: serial));
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(content: Text('Copied $serial')),
                      );
                    },
                    icon: const Icon(Icons.copy_rounded, size: 17),
                  ),
                ],
              ),
            ),

          // Structured Application Details
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (details.isNotEmpty) ...[
                  for (int i = 0; i < details.length; i++) ...[
                    if (i > 0)
                      const Divider(height: 12, color: AppColors.outline),
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        SizedBox(
                          width: 118,
                          child: Text(
                            details[i].$1,
                            style: t.bodySmall?.copyWith(
                              color: AppColors.muted,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            details[i].$2,
                            style: t.bodySmall?.copyWith(
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ] else if (statement.isNotEmpty) ...[
                  Text(statement, style: t.bodySmall),
                ],
                if (reviewerNote.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: AppColors.amber.withValues(alpha: 0.10),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                        color: AppColors.amber.withValues(alpha: 0.35),
                      ),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Casting Team Note',
                          style: t.labelSmall?.copyWith(
                            color: AppColors.brown,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(reviewerNote, style: t.bodySmall),
                      ],
                    ),
                  ),
                ],
                if (createdAt != null) ...[
                  const SizedBox(height: 10),
                  Text(
                    'Applied on ${DateFormat('dd MMM yyyy, hh:mm a').format(createdAt)}',
                    style: t.labelSmall?.copyWith(color: AppColors.muted),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

const _suggestions = [
  (
    'Lead Actor Audition 2026',
    'Acting Opportunities Â· Dec 15',
    '/opportunities',
  ),
  ('Kalinga Gananatya â€” Stage Climax', 'Jatra Shorts Â· 12.4K views', '/shorts'),
  ('Kalyan Bima Insurance', 'Up to â‚¹10,00,000 artist cover', '/insurance'),
  ('Simha (Leo) Daily Horoscope', 'Rasi Phal Â· Panchang', '/astrology'),
];

final articleSearchProvider = FutureProvider.autoDispose
    .family<List<ArticleModel>, String>((ref, query) async {
      await Future<void>.delayed(const Duration(milliseconds: 250));
      if (!ref.mounted) return [];
      return (await ref.read(articlesRepositoryProvider).feed(search: query))
          .items;
    });

class SearchScreen extends ConsumerStatefulWidget {
  const SearchScreen({super.key});
  @override
  ConsumerState<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends ConsumerState<SearchScreen> {
  final _query = TextEditingController();
  @override
  void dispose() {
    _query.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final q = _query.text.trim().toLowerCase();
    final matches = _suggestions
        .where(
          (s) => q
              .split(RegExp(r'\s+'))
              .every((word) => '${s.$1} ${s.$2}'.toLowerCase().contains(word)),
        )
        .toList();
    final results = q.isEmpty ? null : ref.watch(articleSearchProvider(q));
    final articles = results?.asData?.value ?? <ArticleModel>[];
    final t = Theme.of(context).textTheme;
    Widget heading(String text) => Padding(
      padding: const EdgeInsets.symmetric(horizontal: 4),
      child: Text(text, style: t.labelSmall?.copyWith(color: AppColors.muted)),
    );
    return Scaffold(
      appBar: PreferredSize(
        preferredSize: const Size.fromHeight(57),
        child: Material(
          color: Theme.of(context).scaffoldBackgroundColor,
          child: SafeArea(
            bottom: false,
            child: Container(
              height: 57,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              decoration: const BoxDecoration(
                border: Border(bottom: BorderSide(color: AppColors.outline)),
              ),
              child: Row(
                children: [
                  IconButton(
                    tooltip: 'Go back',
                    style: IconButton.styleFrom(
                      minimumSize: const Size(40, 40),
                      maximumSize: const Size(40, 40),
                      padding: EdgeInsets.zero,
                      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                    ),
                    constraints: const BoxConstraints.tightFor(
                      width: 40,
                      height: 40,
                    ),
                    padding: EdgeInsets.zero,
                    onPressed: () {
                      if (context.canPop()) {
                        context.pop();
                      } else {
                        context.go('/home');
                      }
                    },
                    icon: const Icon(StitchIcons.arrow_back, size: 22),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: TextField(
                      controller: _query,
                      style: t.bodyMedium,
                      onChanged: (_) => setState(() {}),
                      textInputAction: TextInputAction.search,
                      decoration: InputDecoration(
                        hintText: 'Search auditions, blogs, shows...',
                        isDense: true,
                        prefixIcon: const Icon(
                          StitchIcons.search,
                          size: 18,
                          color: AppColors.muted,
                        ),
                        prefixIconConstraints: const BoxConstraints(
                          minWidth: 36,
                        ),
                        suffixIcon: q.isEmpty
                            ? null
                            : IconButton(
                                tooltip: 'Clear Search',
                                onPressed: () {
                                  _query.clear();
                                  setState(() {});
                                },
                                icon: const Icon(StitchIcons.close, size: 18),
                              ),
                        contentPadding: const EdgeInsets.symmetric(
                          horizontal: 16,
                          vertical: 8,
                        ),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(999),
                          borderSide: const BorderSide(
                            color: AppColors.outline,
                          ),
                        ),
                        enabledBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(999),
                          borderSide: const BorderSide(
                            color: AppColors.outline,
                          ),
                        ),
                        focusedBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(999),
                          borderSide: const BorderSide(color: AppColors.amber),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 48),
        children: [
          if (q.isEmpty) ...[
            heading('POPULAR SEARCHES'),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final term in [
                  'Lead Actor Audition',
                  'Kalinga Gananatya',
                  'Kalyan Bima',
                  'Simha Rasi Phal',
                ])
                  Material(
                    color: AppColors.card,
                    borderRadius: BorderRadius.circular(99),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(99),
                      onTap: () {
                        _query.text = term;
                        setState(() {});
                      },
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 6,
                        ),
                        child: Text(term, style: t.labelSmall),
                      ),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 24),
          ],
          heading(q.isEmpty ? 'SUGGESTED FOR YOU' : 'SEARCH RESULTS'),
          const SizedBox(height: 8),
          if (matches.isNotEmpty || articles.isNotEmpty)
            DesignCard(
              padding: EdgeInsets.zero,
              child: Column(
                children: [
                  for (int i = 0; i < matches.length; i++) ...[
                    if (i > 0)
                      const Divider(height: 1, color: AppColors.outline),
                    InkWell(
                      onTap: () => context.push(matches[i].$3),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 16,
                          vertical: 12,
                        ),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(matches[i].$1, style: t.titleMedium),
                                  Text(matches[i].$2, style: t.bodySmall),
                                ],
                              ),
                            ),
                            const Icon(
                              StitchIcons.chevron_right,
                              size: 18,
                              color: AppColors.muted,
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                  for (final a in articles) ...[
                    if (matches.isNotEmpty || a != articles.first)
                      const Divider(height: 1, color: AppColors.outline),
                    InkWell(
                      onTap: () => context.push(
                        '/article/${Uri.encodeComponent(a.slug)}',
                        extra: a,
                      ),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 16,
                          vertical: 12,
                        ),
                        child: Row(
                          children: [
                            Expanded(
                              child: Text(a.title, style: t.titleMedium),
                            ),
                            const Icon(
                              StitchIcons.chevron_right,
                              size: 18,
                              color: AppColors.muted,
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
          if (results?.isLoading == true)
            const Padding(
              padding: EdgeInsets.all(16),
              child: LinearProgressIndicator(color: AppColors.amber),
            ),
          if (results?.hasError == true)
            Text(
              'Unable to search news. Check your connection.',
              style: t.bodySmall?.copyWith(color: AppColors.error),
            ),
          if (matches.isEmpty && articles.isEmpty && results?.isLoading != true)
            DesignEmpty(
              'No matching results',
              'Try searching for an audition, troupe, or Rasi sign.',
              action: DesignButton(
                'Clear Search',
                onPressed: () {
                  _query.clear();
                  setState(() {});
                },
              ),
            ),
        ],
      ),
    );
  }
}

final notificationsProvider =
    FutureProvider.autoDispose<List<Map<String, dynamic>>>((ref) async {
      if (ref.watch(authControllerProvider).user == null) return [];
      final res = await ref
          .watch(dioClientProvider)
          .dio
          .get('/notifications', queryParameters: {'limit': 100, 'page': 1});
      final data = DioClient.unwrap(res) as Map<String, dynamic>;
      return (data['items'] as List).cast<Map<String, dynamic>>();
    });

final unreadNotificationsProvider = FutureProvider.autoDispose<int>((
  ref,
) async {
  if (ref.watch(authControllerProvider).user == null) return 0;
  final response = await ref
      .watch(dioClientProvider)
      .dio
      .get('/notifications/unread-count');
  final data = DioClient.unwrap(response) as Map<String, dynamic>;
  return data['count'] as int;
});

class NotificationsScreen extends ConsumerStatefulWidget {
  const NotificationsScreen({super.key});
  @override
  ConsumerState<NotificationsScreen> createState() =>
      _NotificationsScreenState();
}

class _NotificationsScreenState extends ConsumerState<NotificationsScreen> {
  bool _busy = false;
  final Set<String> _dismissedIds = {};

  Future<void> _mark({String? notificationId}) async {
    if (notificationId == null && _busy) return;
    if (notificationId != null) {
      setState(() => _dismissedIds.add(notificationId));
    } else {
      setState(() => _busy = true);
    }
    try {
      final client = ref.read(dioClientProvider).dio;
      await client.patch(
        notificationId == null
            ? '/notifications/read-all'
            : '/notifications/$notificationId/read',
      );
      if (mounted) {
        ref.invalidate(notificationsProvider);
        ref.invalidate(unreadNotificationsProvider);
      }
    } catch (e) {
      if (mounted) {
        if (notificationId != null) {
          setState(() => _dismissedIds.remove(notificationId));
        }
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(DioClient.toApiException(e).toString())),
        );
      }
    } finally {
      if (mounted && notificationId == null) setState(() => _busy = false);
    }
  }

  String _age(dynamic raw) {
    final date = DateTime.tryParse(raw?.toString() ?? '')?.toLocal();
    if (date == null) return '';
    final now = DateTime.now();
    final age = now.difference(date);
    if (age.inMinutes < 1) return 'Just now';
    if (age.inMinutes < 60) return '${age.inMinutes}m ago';
    if (DateUtils.isSameDay(date, now)) return '${age.inHours}h ago';
    if (DateUtils.isSameDay(date, now.subtract(const Duration(days: 1)))) {
      return 'Yesterday';
    }
    return DateFormat('MMM dd').format(date);
  }

  (IconData, Color) _symbol(Map<String, dynamic> n) {
    final tag = '${n['type']} ${n['title']}'.toLowerCase();
    if (tag.contains('audition') || tag.contains('casting')) {
      return (StitchIcons.star, AppColors.amber);
    }
    if (tag.contains('insurance') ||
        tag.contains('bima') ||
        tag.contains('policy')) {
      return (StitchIcons.verified_user, AppColors.success);
    }
    if (tag.contains('rasi') || tag.contains('horoscope')) {
      return (StitchIcons.wb_sunny, AppColors.brown);
    }
    if (tag.contains('short') || tag.contains('video')) {
      return (StitchIcons.smart_display, AppColors.crimson);
    }
    return (StitchIcons.notifications_outlined, AppColors.brown);
  }

  @override
  Widget build(BuildContext context) {
    final data = ref.watch(notificationsProvider);
    final t = Theme.of(context).textTheme;
    return Scaffold(
      appBar: DesignHeader(
        'Notifications',
        actions: [
          InkWell(
            onTap: _busy || !(data.asData?.value.isNotEmpty ?? false)
                ? null
                : () => _mark(),
            child: Text(
              'Clear all',
              style: t.labelSmall?.copyWith(color: AppColors.crimson),
            ),
          ),
        ],
      ),
      body: data.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => DesignEmpty(
          'Unable to load notifications',
          DioClient.toApiException(e).toString(),
          action: DesignButton(
            'Try Again',
            onPressed: () => ref.invalidate(notificationsProvider),
          ),
        ),
        data: (rawItems) {
          final items = rawItems
              .where((n) => !_dismissedIds.contains(n['id']?.toString()))
              .toList();
          if (items.isEmpty) {
            return const Center(
              child: DesignEmpty(
                "You're all caught up",
                'New updates will appear here. Read notifications are automatically removed.',
                icon: StitchIcons.notifications_none,
              ),
            );
          }
          final today = DateUtils.dateOnly(DateTime.now());
          return RefreshIndicator(
            onRefresh: () async {
              ref.invalidate(notificationsProvider);
              ref.invalidate(unreadNotificationsProvider);
              await ref.read(notificationsProvider.future);
            },
            child: ListView(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 48),
              children: [
                Padding(
                  padding: const EdgeInsets.only(bottom: 14),
                  child: Row(
                    children: [
                      const Icon(
                        Icons.auto_delete_outlined,
                        size: 15,
                        color: AppColors.muted,
                      ),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Text(
                          'Tap any notification to read — it will be removed automatically.',
                          style: t.bodySmall?.copyWith(color: AppColors.muted),
                        ),
                      ),
                    ],
                  ),
                ),
                for (final group in ['TODAY', 'EARLIER'])
                  Builder(
                    builder: (c) {
                      final groupItems = items.where((n) {
                        final d = DateTime.tryParse(
                          n['createdAt']?.toString() ?? '',
                        )?.toLocal();
                        return (d != null && !d.isBefore(today)) ==
                            (group == 'TODAY');
                      }).toList();
                      if (groupItems.isEmpty) return const SizedBox();
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 24),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            Padding(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 4,
                              ),
                              child: Text(
                                group,
                                style: t.labelSmall?.copyWith(
                                  color: AppColors.muted,
                                ),
                              ),
                            ),
                            const SizedBox(height: 8),
                            DesignCard(
                              padding: EdgeInsets.zero,
                              child: Column(
                                children: [
                                  for (
                                    int i = 0;
                                    i < groupItems.length;
                                    i++
                                  ) ...[
                                    if (i > 0)
                                      const Divider(
                                        height: 1,
                                        color: AppColors.outline,
                                      ),
                                    Builder(
                                      builder: (c) {
                                        final n = groupItems[i];
                                        final id = n['id']?.toString() ?? '$i';
                                        final title =
                                            n['title']?.toString() ?? '';
                                        final body =
                                            n['body']?.toString() ?? '';
                                        final created = _age(n['createdAt']);
                                        final symbol = _symbol(n);
                                        return Dismissible(
                                          key: ValueKey('notif-$id'),
                                          direction:
                                              DismissDirection.endToStart,
                                          background: Container(
                                            alignment: Alignment.centerRight,
                                            padding: const EdgeInsets.only(
                                              right: 20,
                                            ),
                                            color: AppColors.crimson,
                                            child: const Icon(
                                              Icons.delete_outline,
                                              color: Colors.white,
                                            ),
                                          ),
                                          onDismissed: (_) {
                                            if (id.isNotEmpty) {
                                              _mark(notificationId: id);
                                            }
                                          },
                                          child: InkWell(
                                            onTap: () async {
                                              if (id.isNotEmpty) {
                                                // Auto-delete immediately as soon as user opens/reads it.
                                                _mark(notificationId: id);
                                              }
                                              await showModalBottomSheet<void>(
                                                context: context,
                                                showDragHandle: true,
                                                builder: (sheetCtx) => SafeArea(
                                                  child: Padding(
                                                    padding:
                                                        const EdgeInsets.fromLTRB(
                                                          24,
                                                          8,
                                                          24,
                                                          24,
                                                        ),
                                                    child: Column(
                                                      mainAxisSize:
                                                          MainAxisSize.min,
                                                      crossAxisAlignment:
                                                          CrossAxisAlignment
                                                              .start,
                                                      children: [
                                                        Row(
                                                          children: [
                                                            Container(
                                                              width: 38,
                                                              height: 38,
                                                              decoration:
                                                                  const BoxDecoration(
                                                                    shape: BoxShape
                                                                        .circle,
                                                                    color: AppColors
                                                                        .n50,
                                                                  ),
                                                              child: Icon(
                                                                symbol.$1,
                                                                color:
                                                                    symbol.$2,
                                                                size: 20,
                                                              ),
                                                            ),
                                                            const SizedBox(
                                                              width: 12,
                                                            ),
                                                            Expanded(
                                                              child: Column(
                                                                crossAxisAlignment:
                                                                    CrossAxisAlignment
                                                                        .start,
                                                                children: [
                                                                  Text(
                                                                    title,
                                                                    style: t
                                                                        .titleMedium
                                                                        ?.copyWith(
                                                                          fontWeight:
                                                                              FontWeight.w700,
                                                                        ),
                                                                  ),
                                                                  if (created
                                                                      .isNotEmpty)
                                                                    Text(
                                                                      created,
                                                                      style: t
                                                                          .bodySmall
                                                                          ?.copyWith(
                                                                            color:
                                                                                AppColors.muted,
                                                                          ),
                                                                    ),
                                                                ],
                                                              ),
                                                            ),
                                                          ],
                                                        ),
                                                        const SizedBox(
                                                          height: 14,
                                                        ),
                                                        Text(
                                                          body,
                                                          style: t.bodyMedium,
                                                        ),
                                                        const SizedBox(
                                                          height: 20,
                                                        ),
                                                        SizedBox(
                                                          width:
                                                              double.infinity,
                                                          child: DesignButton(
                                                            'Done',
                                                            onPressed: () =>
                                                                Navigator.of(
                                                                  sheetCtx,
                                                                ).pop(),
                                                          ),
                                                        ),
                                                      ],
                                                    ),
                                                  ),
                                                ),
                                              );
                                            },
                                            child: Padding(
                                            padding: const EdgeInsets.symmetric(
                                              horizontal: 16,
                                              vertical: 12,
                                            ),
                                            child: Row(
                                              crossAxisAlignment:
                                                  group == 'TODAY'
                                                  ? CrossAxisAlignment.center
                                                  : CrossAxisAlignment.start,
                                              children: [
                                                Container(
                                                  width: 40,
                                                  height: 40,
                                                  decoration:
                                                      const BoxDecoration(
                                                        shape: BoxShape.circle,
                                                        color: AppColors.n50,
                                                      ),
                                                  child: Icon(
                                                    symbol.$1,
                                                    color: symbol.$2,
                                                    size: 20,
                                                    fill: group == 'TODAY'
                                                        ? 1
                                                        : 0,
                                                  ),
                                                ),
                                                const SizedBox(width: 12),
                                                Expanded(
                                                  child: Column(
                                                    crossAxisAlignment:
                                                        CrossAxisAlignment
                                                            .start,
                                                    children: [
                                                      Text(
                                                        n['title'] ?? '',
                                                        style: t.titleMedium,
                                                      ),
                                                      const SizedBox(height: 2),
                                                      Text(
                                                        n['body'] ?? '',
                                                        style: t.bodySmall,
                                                      ),
                                                      const SizedBox(height: 2),
                                                      Text(
                                                        _age(n['createdAt']),
                                                        style: t.bodySmall,
                                                      ),
                                                    ],
                                                  ),
                                                ),
                                                if (n['isRead'] != true) ...[
                                                  const SizedBox(width: 12),
                                                  Container(
                                                    width: 8,
                                                    height: 8,
                                                    decoration:
                                                        const BoxDecoration(
                                                          shape:
                                                              BoxShape.circle,
                                                          color:
                                                              AppColors.crimson,
                                                        ),
                                                  ),
                                                ],
                                              ],
                                            ),
                                          ),
                                          ),
                                        );
                                      },
                                    ),
                                  ],
                                ],
                              ),
                            ),
                          ],
                        ),
                      );
                    },
                  ),
              ],
            ),
          );
        },
      ),
    );
  }
}

class BlogsScreen extends ConsumerStatefulWidget {
  const BlogsScreen({super.key});
  @override
  ConsumerState<BlogsScreen> createState() => _BlogsScreenState();
}

class _BlogsScreenState extends ConsumerState<BlogsScreen> {
  String? _categoryId;
  bool _breaking = false;
  String _sort = 'latest';
  ContentFilter get _query => (categoryId: _categoryId, kind: 'blog', language: null, breaking: _breaking, sort: _sort);
  @override
  Widget build(BuildContext context) {
    final state = ref.watch(contentFeedProvider(_query));
    final t = Theme.of(context).textTheme;
    final categoryRows = ref.watch(categoriesProvider).value ?? [];
    final categories = ['All', ...categoryRows.map((row) => row.label(ref.watch(languageProvider)))];
    final selected = categoryRows.indexWhere((row) => row.id == _categoryId) + 1;
    final filtered = state.items;
    Widget image(
      ArticleModel a, {
      double? width,
      double? height,
      int index = 1,
      double radius = 0,
    }) => a.coverUrl == null
        ? DesignImage(
            'shorts_blogs',
            index,
            width: width,
            height: height,
            radius: radius,
          )
        : ClipRRect(
            borderRadius: BorderRadius.circular(radius),
            child: Image.network(
              a.coverUrl!,
              width: width,
              height: height,
              fit: BoxFit.cover,
              errorBuilder: (_, _, _) => DesignImage(
                'shorts_blogs',
                index,
                width: width,
                height: height,
                radius: radius,
              ),
            ),
          );
    String date(ArticleModel a) => a.publishedAt == null
        ? 'Aditya Editorial Desk'
        : DateFormat('MMM d, yyyy').format(a.publishedAt!);
    return Scaffold(
      appBar: DesignHeader(
        'News',
        back: false,
        actions: [
          IconButton(
            tooltip: 'Search blogs',
            onPressed: () => context.push('/search'),
            icon: const Icon(StitchIcons.search, size: 22),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () => ref.read(contentFeedProvider(_query).notifier).load(),
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
          children: [
            SingleChildScrollView(scrollDirection: Axis.horizontal, child: SizedBox(width: (categories.length * 100.0).clamp(340, 2000), child: DesignTabs(
              labels: categories,
              selected: selected,
              onSelected: (i) => setState(() => _categoryId = i == 0 ? null : categoryRows[i - 1].id),
            ))),
            Row(children: [
              FilterChip(label: const Text('Breaking'), selected: _breaking,
                onSelected: (value) => setState(() => _breaking = value)),
              const Spacer(),
              DropdownButton<String>(value: _sort, underline: const SizedBox.shrink(),
                items: const [DropdownMenuItem(value: 'latest', child: Text('Latest')),
                  DropdownMenuItem(value: 'popular', child: Text('Most read'))],
                onChanged: (value) => setState(() => _sort = value ?? 'latest')),
            ]),
            const SizedBox(height: 16),
            if (state.isLoading)
              const Center(child: CircularProgressIndicator()),
            for (final a in filtered) ...[
              if (state.items.isNotEmpty && a.id == state.items.first.id)
                DesignCard(
                  padding: EdgeInsets.zero,
                  onTap: () => context.push(
                    '/article/${Uri.encodeComponent(a.slug)}',
                    extra: a,
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      AspectRatio(aspectRatio: 16 / 9, child: image(a)),
                      Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              (a.categoryLabel ?? 'News').toUpperCase(),
                              style: t.labelSmall?.copyWith(
                                color: AppColors.crimson,
                                letterSpacing: 1.1,
                              ),
                            ),
                            const SizedBox(height: 6),
                            Text(a.title, style: t.headlineSmall),
                            const SizedBox(height: 6),
                            Text(date(a), style: t.bodySmall),
                          ],
                        ),
                      ),
                    ],
                  ),
                )
              else
                DesignCard(
                  padding: const EdgeInsets.all(12),
                  onTap: () => context.push(
                    '/article/${Uri.encodeComponent(a.slug)}',
                    extra: a,
                  ),
                  child: Row(
                    children: [
                      image(a, width: 96, height: 80, index: 2, radius: 16),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              a.categoryLabel ?? 'News',
                              style: t.labelSmall?.copyWith(
                                color: AppColors.crimson,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(a.title, style: t.titleMedium),
                            const SizedBox(height: 4),
                            Text(date(a), style: t.bodySmall),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              SizedBox(height: a.id == state.items.first.id ? 16 : 12),
            ],
            if (state.hasMore && !state.isLoading)
              TextButton(onPressed: state.isLoadingMore ? null : () => ref.read(contentFeedProvider(_query).notifier).loadMore(),
                child: Text(state.isLoadingMore ? 'Loadingâ€¦' : 'Load more')),
            if (state.error != null && filtered.isNotEmpty)
              TextButton(onPressed: () => ref.read(contentFeedProvider(_query).notifier).load(), child: const Text('Connection interrupted Â· Retry')),
            if (!state.isLoading && filtered.isEmpty)
              DesignEmpty(
                'No stories available',
                state.error ?? 'New stories will be published here.',
                icon: StitchIcons.newspaper,
                action: DesignButton(
                  'Refresh',
                  onPressed: () => ref.read(contentFeedProvider(_query).notifier).load(),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
