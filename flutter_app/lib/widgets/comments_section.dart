import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../core/theme/app_colors.dart';
import '../core/theme/app_spacing.dart';
import '../providers/app_providers.dart';
import '../providers/auth_controller.dart';

class CommentItem {
  const CommentItem({
    required this.id,
    required this.body,
    required this.author,
    required this.createdAt,
  });

  final String id;
  final String body;
  final String author;
  final DateTime? createdAt;

  factory CommentItem.fromJson(Map<String, dynamic> j) {
    final user = j['user'] as Map<String, dynamic>?;
    return CommentItem(
      id: j['id'] as String? ?? '',
      body: j['body'] as String? ?? '',
      author: (user?['name'] as String?)?.trim().isNotEmpty == true
          ? user!['name'] as String
          : 'ପାଠକ / Reader',
      createdAt: j['createdAt'] != null
          ? DateTime.tryParse(j['createdAt'] as String)
          : null,
    );
  }
}

/// Reusable comments list + composer for both Article Detail and Jatra Shorts.
class CommentsSection extends ConsumerStatefulWidget {
  const CommentsSection({
    super.key,
    required this.endpoint,
    this.onCountChanged,
    this.scrollController,
  });

  /// e.g. `/articles/<id>/comments` or `/shorts/<id>/comments`
  final String endpoint;
  final ValueChanged<int>? onCountChanged;
  final ScrollController? scrollController;

  @override
  ConsumerState<CommentsSection> createState() => _CommentsSectionState();
}

class _CommentsSectionState extends ConsumerState<CommentsSection> {
  final _ctrl = TextEditingController();
  final List<CommentItem> _items = [];
  final Set<String> _hiddenIds = {};
  final Set<String> _blockedAuthors = {};
  int _total = 0;
  int _page = 1;
  bool _loading = true;
  bool _posting = false;
  bool _hasMore = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load(reset: true);
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  Future<void> _load({bool reset = false}) async {
    if (reset) {
      _page = 1;
      setState(() {
        _loading = true;
        _error = null;
      });
    }
    try {
      final res = await ref
          .read(dioClientProvider)
          .dio
          .get<Map<String, dynamic>>(
            widget.endpoint,
            queryParameters: {'page': _page, 'limit': 20},
          );
      final payload =
          res.data?['data'] as Map<String, dynamic>? ?? res.data ?? {};
      final raw = (payload['items'] as List<dynamic>? ?? [])
          .whereType<Map<String, dynamic>>()
          .map(CommentItem.fromJson)
          .toList();
      final total = (payload['total'] as num?)?.toInt() ?? raw.length;
      if (!mounted) return;
      setState(() {
        if (reset) _items.clear();
        _items.addAll(raw);
        _total = total;
        _hasMore = _items.length < total;
        _loading = false;
      });
      widget.onCountChanged?.call(total);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'ମତାମତ ଲୋଡ୍ ହୋଇପାରିଲା ନାହିଁ।';
      });
    }
  }

  Future<void> _submit() async {
    final text = _ctrl.text.trim();
    if (text.isEmpty || _posting) return;
    setState(() => _posting = true);
    try {
      final res = await ref
          .read(dioClientProvider)
          .dio
          .post<Map<String, dynamic>>(widget.endpoint, data: {'body': text});
      final created = res.data?['data'] as Map<String, dynamic>? ?? res.data;
      if (!mounted) return;
      _ctrl.clear();
      if (created != null) {
        setState(() {
          _items.insert(0, CommentItem.fromJson(created));
          _total += 1;
        });
        widget.onCountChanged?.call(_total);
      } else {
        await _load(reset: true);
      }
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(e.toString())));
    } finally {
      if (mounted) setState(() => _posting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final auth = ref.watch(authControllerProvider);
    final isSignedIn = auth.status == AuthStatus.authenticated;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('ମତାମତ ($_total)', style: t.titleMedium),
        const SizedBox(height: AppSpacing.md),
        if (isSignedIn)
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Expanded(
                child: TextField(
                  controller: _ctrl,
                  minLines: 1,
                  maxLines: 3,
                  decoration: const InputDecoration(
                    hintText: 'ଆପଣଙ୍କ ମତାମତ ଲେଖନ୍ତୁ…',
                  ),
                ),
              ),
              const SizedBox(width: AppSpacing.sm),
              FilledButton(
                onPressed: _posting ? null : _submit,
                child: _posting
                    ? const SizedBox(
                        width: 16,
                        height: 16,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: Colors.white,
                        ),
                      )
                    : const Text('ପଠାନ୍ତୁ'),
              ),
            ],
          )
        else
          Card(
            child: Padding(
              padding: const EdgeInsets.all(AppSpacing.md),
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      'ମତାମତ ଦେବା ପାଇଁ ସାଇନ୍ ଇନ୍ କରନ୍ତୁ।',
                      style: t.bodyMedium,
                    ),
                  ),
                  FilledButton(
                    onPressed: () => context.push('/login'),
                    child: const Text('ସାଇନ୍ ଇନ୍'),
                  ),
                ],
              ),
            ),
          ),
        const SizedBox(height: AppSpacing.lg),
        if (_loading)
          const Padding(
            padding: EdgeInsets.symmetric(vertical: AppSpacing.lg),
            child: Center(child: CircularProgressIndicator(strokeWidth: 2)),
          )
        else if (_error != null)
          Text(_error!, style: t.bodyMedium?.copyWith(color: AppColors.error))
        else if (_items.isEmpty)
          Text(
            'ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ମତାମତ ନାହିଁ। ପ୍ରଥମେ ମତାମତ ଦିଅନ୍ତୁ!',
            style: t.bodyMedium,
          )
        else ...[
          Builder(
            builder: (context) {
              final visible = _items
                  .where(
                    (c) =>
                        !_hiddenIds.contains(c.id) &&
                        !_blockedAuthors.contains(c.author),
                  )
                  .toList();
              return ListView.separated(
                controller: widget.scrollController,
                shrinkWrap: widget.scrollController == null,
                physics: widget.scrollController == null
                    ? const NeverScrollableScrollPhysics()
                    : null,
                itemCount: visible.length,
                separatorBuilder: (_, _) =>
                    const SizedBox(height: AppSpacing.sm),
                itemBuilder: (context, i) {
                  final c = visible[i];
                  return Card(
                    child: Padding(
                      padding: const EdgeInsets.fromLTRB(
                        AppSpacing.md,
                        AppSpacing.sm,
                        AppSpacing.xs,
                        AppSpacing.md,
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: Text(c.author, style: t.labelLarge),
                              ),
                              PopupMenuButton<String>(
                                tooltip: 'Moderation options',
                                icon: const Icon(
                                  Icons.more_vert_rounded,
                                  size: 18,
                                ),
                                onSelected: (action) {
                                  if (action == 'report') {
                                    setState(() => _hiddenIds.add(c.id));
                                    ScaffoldMessenger.of(context).showSnackBar(
                                      const SnackBar(
                                        content: Text(
                                          'Comment reported for moderation and hidden.',
                                        ),
                                      ),
                                    );
                                  } else if (action == 'block') {
                                    setState(
                                      () => _blockedAuthors.add(c.author),
                                    );
                                    ScaffoldMessenger.of(context).showSnackBar(
                                      SnackBar(
                                        content: Text(
                                          'Blocked comments from ${c.author}.',
                                        ),
                                      ),
                                    );
                                  }
                                },
                                itemBuilder: (_) => const [
                                  PopupMenuItem(
                                    value: 'report',
                                    child: Text('Report & hide comment'),
                                  ),
                                  PopupMenuItem(
                                    value: 'block',
                                    child: Text('Block user'),
                                  ),
                                ],
                              ),
                            ],
                          ),
                          const SizedBox(height: 2),
                          Padding(
                            padding: const EdgeInsets.only(right: AppSpacing.sm),
                            child: Text(c.body, style: t.bodyMedium),
                          ),
                        ],
                      ),
                    ),
                  );
                },
              );
            },
          ),
          if (_hasMore) ...[
            const SizedBox(height: AppSpacing.md),
            Center(
              child: OutlinedButton(
                onPressed: () {
                  _page += 1;
                  _load();
                },
                child: const Text('ଆହୁରି ଦେଖନ୍ତୁ'),
              ),
            ),
          ],
        ],
      ],
    );
  }
}

Future<void> showCommentsModalSheet(
  BuildContext context, {
  required String endpoint,
  ValueChanged<int>? onCountChanged,
}) {
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    builder: (context) => DraggableScrollableSheet(
      initialChildSize: 0.72,
      minChildSize: 0.45,
      maxChildSize: 0.92,
      expand: false,
      builder: (context, scrollController) => Container(
        decoration: BoxDecoration(
          color: Theme.of(context).scaffoldBackgroundColor,
          borderRadius: const BorderRadius.vertical(
            top: Radius.circular(AppSpacing.rLg),
          ),
        ),
        padding: EdgeInsets.fromLTRB(
          AppSpacing.lg,
          AppSpacing.lg,
          AppSpacing.lg,
          MediaQuery.viewInsetsOf(context).bottom + AppSpacing.lg,
        ),
        child: SingleChildScrollView(
          controller: scrollController,
          child: CommentsSection(
            endpoint: endpoint,
            onCountChanged: onCountChanged,
          ),
        ),
      ),
    ),
  );
}
