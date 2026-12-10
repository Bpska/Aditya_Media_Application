import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/responsive/responsive.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_spacing.dart';
import '../../data/models/village_model.dart';
import '../../providers/village_provider.dart';
import '../../widgets/async_views.dart';
import 'village_correction_sheet.dart';

/// Screen 10 — Village detail.
/// [seed] is the list-row's already-fetched [VillageModel] (passed via go_router
/// `extra`) so the header renders instantly; [villageDetailProvider] then
/// refreshes it from `GET /villages/:id`.
class VillageDetailScreen extends ConsumerWidget {
  const VillageDetailScreen({super.key, required this.villageId, this.seed});
  final String villageId;
  final VillageModel? seed;

  Future<void> _openDirections(VillageModel v) async {
    final uri = v.hasCoordinates
        ? Uri.parse(
            'https://www.google.com/maps/dir/?api=1&destination=${v.latitude},${v.longitude}',
          )
        : Uri.parse(
            'https://www.google.com/maps/search/?api=1&query=${Uri.encodeComponent('${v.name}, ${v.district}, Odisha')}',
          );
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(villageDetailProvider(villageId));

    return Scaffold(
      appBar: AppBar(
        title: const Text('ଗ୍ରାମ ବିବରଣୀ'),
        actions: [
          IconButton(icon: const Icon(Icons.share_rounded), onPressed: () {}),
        ],
      ),
      body: async.when(
        loading: () => seed == null
            ? const LoadingView()
            : _Body(village: seed!, onDirections: _openDirections),
        error: (e, _) => seed == null
            ? ErrorView(
                message: e.toString(),
                onRetry: () => ref.invalidate(villageDetailProvider(villageId)),
              )
            : _Body(village: seed!, onDirections: _openDirections),
        data: (v) => _Body(village: v, onDirections: _openDirections),
      ),
    );
  }
}

class _Body extends ConsumerWidget {
  const _Body({required this.village, required this.onDirections});
  final VillageModel village;
  final Future<void> Function(VillageModel) onDirections;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = Theme.of(context).textTheme;
    final nearby = ref.watch(nearbyVillagesProvider(village));

    return ListView(
      padding: context.listPadding,
      children: [
        // Breadcrumb: State > District > Block > GP
        Wrap(
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            Text(village.state, style: t.bodySmall),
            const Icon(Icons.chevron_right_rounded, size: 16),
            Text(village.district, style: t.bodySmall),
            if (village.block != null) ...[
              const Icon(Icons.chevron_right_rounded, size: 16),
              Text(village.block!, style: t.bodySmall),
            ],
          ],
        ),
        const SizedBox(height: AppSpacing.sm),
        Text(village.name, style: t.headlineSmall),
        if (village.pin != null)
          Padding(
            padding: const EdgeInsets.only(top: AppSpacing.xs),
            child: Text(
              'PIN ${village.pin}',
              style: t.bodyMedium?.copyWith(color: AppColors.brown),
            ),
          ),
        const SizedBox(height: AppSpacing.xl),

        // Embedded map: a static placeholder (no map SDK is in pubspec.yaml yet —
        // see report for the OSM-vs-Google-Maps decision), with an OSM attribution
        // line matching the spec, and a live "open in Google Maps" deep link.
        ClipRRect(
          borderRadius: BorderRadius.circular(AppSpacing.rLg),
          child: Container(
            height: 180,
            width: double.infinity,
            color: AppColors.n200,
            child: Stack(
              children: [
                const Center(
                  child: Icon(
                    Icons.map_outlined,
                    size: 48,
                    color: AppColors.n500,
                  ),
                ),
                Positioned(
                  left: AppSpacing.sm,
                  bottom: AppSpacing.sm,
                  child: Text(
                    '© OpenStreetMap contributors',
                    style: t.bodySmall?.copyWith(color: AppColors.n700),
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: AppSpacing.md),
        SizedBox(
          width: double.infinity,
          child: FilledButton.icon(
            style: FilledButton.styleFrom(
              backgroundColor: AppColors.amber,
              foregroundColor: AppColors.ink,
            ),
            onPressed: () => onDirections(village),
            icon: const Icon(Icons.map_rounded, size: 18),
            label: const Text('ଗୁଗୁଲ୍ ମ୍ୟାପ୍ ରେ ଦିଗ ଦେଖାନ୍ତୁ'),
          ),
        ),
        const SizedBox(height: AppSpacing.xl),

        // 2x2 info-card grid.
        GridView.count(
          crossAxisCount: context.isCompact ? 2 : 4,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: AppSpacing.md,
          crossAxisSpacing: AppSpacing.md,
          childAspectRatio: 1.3,
          children: [
            const _InfoCard(
              icon: Icons.local_post_office_outlined,
              title: 'ଡାକଘର',
              value: '—',
            ),
            _InfoCard(
              icon: Icons.local_police_outlined,
              title: 'ଥାନା',
              value: village.policeStation ?? '—',
              onCall: village.policeStation != null ? () {} : null,
            ),
            _InfoCard(
              icon: Icons.account_balance_outlined,
              title: 'ବ୍ଲକ୍ କାର୍ଯ୍ୟାଳୟ',
              value: village.block ?? '—',
            ),
            _InfoCard(
              icon: Icons.location_city_outlined,
              title: 'ଜିଲ୍ଲା ସଦର',
              value: village.district,
              onRoute: () => onDirections(village),
            ),
          ],
        ),
        const SizedBox(height: AppSpacing.xl),

        Text('ପାଖ ଗ୍ରାମ', style: t.titleMedium),
        const SizedBox(height: AppSpacing.sm),
        nearby.when(
          loading: () => const SizedBox(
            height: 40,
            child: Center(child: CircularProgressIndicator(strokeWidth: 2)),
          ),
          error: (e, _) => const SizedBox.shrink(),
          data: (list) {
            if (list.isEmpty) return const SizedBox.shrink();
            return Wrap(
              spacing: AppSpacing.sm,
              runSpacing: AppSpacing.sm,
              children: [
                for (final n in list)
                  ActionChip(
                    label: Text(n.name),
                    onPressed: () =>
                        context.push('/villages/${n.id}', extra: n),
                  ),
              ],
            );
          },
        ),
        const SizedBox(height: AppSpacing.xl),

        SizedBox(
          width: double.infinity,
          child: OutlinedButton(
            onPressed: () => showVillageCorrectionSheet(context, village),
            child: const Text('ସଂଶୋଧନ ପ୍ରସ୍ତାବ ଦିଅନ୍ତୁ'),
          ),
        ),
        const SizedBox(height: AppSpacing.xl),
      ],
    );
  }
}

class _InfoCard extends StatelessWidget {
  const _InfoCard({
    required this.icon,
    required this.title,
    required this.value,
    this.onCall,
    this.onRoute,
  });
  final IconData icon;
  final String title;
  final String value;
  final VoidCallback? onCall;
  final VoidCallback? onRoute;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.md),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Icon(icon, color: AppColors.brown),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: t.labelSmall),
                Text(
                  value,
                  style: t.bodyMedium,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
            if (onCall != null || onRoute != null)
              Row(
                children: [
                  if (onCall != null)
                    IconButton(
                      padding: EdgeInsets.zero,
                      constraints: const BoxConstraints(),
                      icon: const Icon(Icons.call_rounded, size: 18),
                      onPressed: onCall,
                    ),
                  if (onRoute != null)
                    IconButton(
                      padding: EdgeInsets.zero,
                      constraints: const BoxConstraints(),
                      icon: const Icon(Icons.directions_rounded, size: 18),
                      onPressed: onRoute,
                    ),
                ],
              ),
          ],
        ),
      ),
    );
  }
}
