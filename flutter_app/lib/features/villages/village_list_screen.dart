import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/responsive/responsive.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_spacing.dart';
import '../../data/models/village_model.dart';
import '../../providers/village_provider.dart';
import '../../widgets/async_views.dart';

/// Screen 9 — Village Directory list.
class VillageListScreen extends ConsumerStatefulWidget {
  const VillageListScreen({super.key});

  @override
  ConsumerState<VillageListScreen> createState() => _VillageListScreenState();
}

class _VillageListScreenState extends ConsumerState<VillageListScreen> {
  final _searchCtrl = TextEditingController();
  final _scrollCtrl = ScrollController();

  @override
  void initState() {
    super.initState();
    _scrollCtrl.addListener(() {
      if (_scrollCtrl.position.pixels >
          _scrollCtrl.position.maxScrollExtent - 300) {
        ref.read(villageSearchProvider.notifier).loadMore();
      }
    });
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    _scrollCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(villageSearchProvider);
    final t = Theme.of(context).textTheme;

    return Scaffold(
      body: CustomScrollView(
        controller: _scrollCtrl,
        slivers: [
          SliverToBoxAdapter(
            child: Container(
              width: double.infinity,
              color: AppColors.success,
              padding: EdgeInsets.fromLTRB(
                context.pageGutter,
                MediaQuery.paddingOf(context).top + AppSpacing.lg,
                context.pageGutter,
                AppSpacing.xl,
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      IconButton(
                        tooltip: 'Back',
                        padding: EdgeInsets.zero,
                        constraints: const BoxConstraints.tightFor(
                          width: 36,
                          height: 36,
                        ),
                        icon: const Icon(
                          Icons.arrow_back_rounded,
                          color: AppColors.n0,
                        ),
                        onPressed: () {
                          if (context.canPop()) {
                            context.pop();
                          } else {
                            context.go('/services');
                          }
                        },
                      ),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Text(
                          'ଓଡ଼ିଶା ଗ୍ରାମ ନିର୍ଦେଶିକା',
                          style: t.headlineSmall?.copyWith(
                            color: AppColors.n0,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: AppSpacing.xs),
                  Text(
                    '45,000+ ଗ୍ରାମ · 30 ଜିଲ୍ଲା',
                    style: t.bodyMedium?.copyWith(
                      color: AppColors.n0.withValues(alpha: 0.85),
                    ),
                  ),
                  const SizedBox(height: AppSpacing.lg),
                  TextField(
                    controller: _searchCtrl,
                    textInputAction: TextInputAction.search,
                    decoration: InputDecoration(
                      filled: true,
                      fillColor: AppColors.n0,
                      hintText: 'ଗ୍ରାମ ନାମ, ପିନ୍ କୋଡ୍ କିମ୍ବା ଥାନା ଖୋଜନ୍ତୁ…',
                      prefixIcon: const Icon(Icons.search_rounded),
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(AppSpacing.rPill),
                        borderSide: BorderSide.none,
                      ),
                    ),
                    onSubmitted: (v) =>
                        ref.read(villageSearchProvider.notifier).setQuery(v),
                    onChanged: (v) {
                      if (v.isEmpty) {
                        ref.read(villageSearchProvider.notifier).setQuery('');
                      }
                    },
                  ),
                ],
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: SizedBox(
              height: 44,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                padding: EdgeInsets.symmetric(
                  horizontal: context.pageGutter,
                  vertical: AppSpacing.sm,
                ),
                itemCount: kOdishaDistricts.length + 1,
                separatorBuilder: (_, _) =>
                    const SizedBox(width: AppSpacing.sm),
                itemBuilder: (context, i) {
                  if (i == 0) {
                    final selected = state.district == null;
                    return ChoiceChip(
                      label: const Text('ସମସ୍ତ'),
                      selected: selected,
                      selectedColor: AppColors.success.withValues(alpha: 0.2),
                      onSelected: (_) => ref
                          .read(villageSearchProvider.notifier)
                          .setDistrict(null),
                    );
                  }
                  final d = kOdishaDistricts[i - 1];
                  final selected = state.district == d;
                  return ChoiceChip(
                    label: Text(d),
                    selected: selected,
                    selectedColor: AppColors.success.withValues(alpha: 0.2),
                    onSelected: (_) =>
                        ref.read(villageSearchProvider.notifier).setDistrict(d),
                  );
                },
              ),
            ),
          ),
          if (state.isLoading)
            const SliverFillRemaining(child: LoadingView())
          else if (state.error != null)
            SliverFillRemaining(
              child: ErrorView(
                message: state.error!,
                onRetry: () => ref.read(villageSearchProvider.notifier).load(),
              ),
            )
          else if (state.items.isEmpty)
            const SliverFillRemaining(
              child: EmptyView(message: 'କୌଣସି ଗ୍ରାମ ମିଳିଲା ନାହିଁ'),
            )
          else
            SliverPadding(
              padding: EdgeInsets.fromLTRB(
                context.pageGutter,
                AppSpacing.lg,
                context.pageGutter,
                AppSpacing.xl,
              ),
              sliver: SliverList.separated(
                itemCount: state.items.length + (state.hasMore ? 1 : 0),
                separatorBuilder: (_, _) =>
                    const SizedBox(height: AppSpacing.md),
                itemBuilder: (context, i) {
                  if (i >= state.items.length) {
                    return const Padding(
                      padding: EdgeInsets.symmetric(vertical: AppSpacing.lg),
                      child: Center(child: CircularProgressIndicator()),
                    );
                  }
                  return _VillageCard(village: state.items[i]);
                },
              ),
            ),
        ],
      ),
    );
  }
}

class _VillageCard extends StatelessWidget {
  const _VillageCard({required this.village});
  final VillageModel village;

  Future<void> _call(BuildContext context) async {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('ଏହି ଗ୍ରାମ ପାଇଁ ଫୋନ୍ ନମ୍ବର ଉପଲବ୍ଧ ନାହିଁ')),
    );
  }

  Future<void> _openDirections() async {
    final uri = village.hasCoordinates
        ? Uri.parse(
            'https://www.google.com/maps/dir/?api=1&destination=${village.latitude},${village.longitude}',
          )
        : Uri.parse(
            'https://www.google.com/maps/search/?api=1&query=${Uri.encodeComponent('${village.name}, ${village.district}, Odisha')}',
          );
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => context.push('/villages/${village.id}', extra: village),
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.lg),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      village.name,
                      style: t.titleMedium,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                  if (village.pin != null)
                    InkWell(
                      borderRadius: BorderRadius.circular(AppSpacing.rPill),
                      onTap: () {
                        Clipboard.setData(ClipboardData(text: village.pin!));
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(content: Text('PIN ${village.pin} copied')),
                        );
                      },
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: AppSpacing.md,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: AppColors.n100,
                          borderRadius: BorderRadius.circular(AppSpacing.rPill),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              village.pin!,
                              style: t.bodySmall?.copyWith(
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            const SizedBox(width: 4),
                            const Icon(Icons.copy_rounded, size: 14),
                          ],
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: AppSpacing.sm),
              Wrap(
                spacing: AppSpacing.sm,
                runSpacing: AppSpacing.xs,
                children: [
                  if (village.block != null)
                    _Tag(label: 'ବ୍ଲକ୍ ${village.block}'),
                  _Tag(label: 'ଜିଲ୍ଲା ${village.district}'),
                  if (village.policeStation != null)
                    _Tag(label: 'ଥାନା ${village.policeStation}'),
                ],
              ),
              const SizedBox(height: AppSpacing.lg),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: () => _call(context),
                      icon: const Icon(Icons.call_rounded, size: 18),
                      label: const Text('କଲ୍'),
                    ),
                  ),
                  const SizedBox(width: AppSpacing.sm),
                  Expanded(
                    child: FilledButton.icon(
                      style: FilledButton.styleFrom(
                        backgroundColor: AppColors.success,
                      ),
                      onPressed: _openDirections,
                      icon: const Icon(Icons.directions_rounded, size: 18),
                      label: const Text('ଦିଗ ଦେଖାନ୍ତୁ'),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Tag extends StatelessWidget {
  const _Tag({required this.label});
  final String label;
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.sm,
        vertical: 2,
      ),
      decoration: BoxDecoration(
        color: AppColors.n100,
        borderRadius: BorderRadius.circular(AppSpacing.rSm),
      ),
      child: Text(label, style: Theme.of(context).textTheme.bodySmall),
    );
  }
}
