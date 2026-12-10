import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/network/api_exception.dart';
import '../data/models/village_model.dart';
import 'app_providers.dart';

class VillageSearchState {
  const VillageSearchState({
    this.items = const [],
    this.isLoading = true,
    this.isLoadingMore = false,
    this.error,
    this.page = 1,
    this.hasMore = true,
    this.query = '',
    this.district,
    this.totalCount = 0,
  });

  final List<VillageModel> items;
  final bool isLoading;
  final bool isLoadingMore;
  final String? error;
  final int page;
  final bool hasMore;
  final String query;
  final String? district;
  final int totalCount;

  VillageSearchState copyWith({
    List<VillageModel>? items,
    bool? isLoading,
    bool? isLoadingMore,
    String? error,
    int? page,
    bool? hasMore,
    String? query,
    String? district,
    bool clearDistrict = false,
    int? totalCount,
  }) => VillageSearchState(
    items: items ?? this.items,
    isLoading: isLoading ?? this.isLoading,
    isLoadingMore: isLoadingMore ?? this.isLoadingMore,
    error: error,
    page: page ?? this.page,
    hasMore: hasMore ?? this.hasMore,
    query: query ?? this.query,
    district: clearDistrict ? null : (district ?? this.district),
    totalCount: totalCount ?? this.totalCount,
  );
}

/// Odisha has 30 districts (per the design spec's "30 ଜିଲ୍ଲା" header subtitle);
/// kept as a static filter-chip list since there is no districts endpoint.
const kOdishaDistricts = <String>[
  'Angul',
  'Balangir',
  'Balasore',
  'Bargarh',
  'Bhadrak',
  'Boudh',
  'Cuttack',
  'Deogarh',
  'Dhenkanal',
  'Gajapati',
  'Ganjam',
  'Jagatsinghpur',
  'Jajpur',
  'Jharsuguda',
  'Kalahandi',
  'Kandhamal',
  'Kendrapara',
  'Kendujhar',
  'Khordha',
  'Koraput',
  'Malkangiri',
  'Mayurbhanj',
  'Nabarangpur',
  'Nayagarh',
  'Nuapada',
  'Puri',
  'Rayagada',
  'Sambalpur',
  'Subarnapur',
  'Sundargarh',
];

final villageSearchProvider =
    NotifierProvider<VillageSearchController, VillageSearchState>(
      VillageSearchController.new,
    );

class VillageSearchController extends Notifier<VillageSearchState> {
  @override
  VillageSearchState build() {
    Future.microtask(() => load());
    return const VillageSearchState();
  }

  Future<void> load({
    String? query,
    String? district,
    bool clearDistrict = false,
  }) async {
    final q = query ?? state.query;
    final d = clearDistrict ? null : (district ?? state.district);
    state = VillageSearchState(isLoading: true, query: q, district: d);
    try {
      final page = await ref
          .read(villagesRepositoryProvider)
          .search(page: 1, query: q, district: d);
      if (!ref.mounted) return;
      state = state.copyWith(
        items: page.items,
        isLoading: false,
        page: 1,
        hasMore: page.hasMore,
        totalCount:
            page.items.length + (page.hasMore ? page.totalPages * 20 : 0),
      );
    } on ApiException catch (e) {
      if (!ref.mounted) return;
      state = state.copyWith(
        isLoading: false,
        error: e.message,
        hasMore: false,
      );
    }
  }

  Future<void> loadMore() async {
    if (state.isLoadingMore || !state.hasMore || state.isLoading) return;
    state = state.copyWith(isLoadingMore: true);
    try {
      final next = state.page + 1;
      final page = await ref
          .read(villagesRepositoryProvider)
          .search(page: next, query: state.query, district: state.district);
      if (!ref.mounted) return;
      state = state.copyWith(
        items: [...state.items, ...page.items],
        isLoadingMore: false,
        page: next,
        hasMore: page.hasMore,
      );
    } on ApiException catch (e) {
      if (!ref.mounted) return;
      state = state.copyWith(isLoadingMore: false, error: e.message);
    }
  }

  void setQuery(String q) => load(query: q);

  void setDistrict(String? district) =>
      district == null ? load(clearDistrict: true) : load(district: district);
}

/// Village detail + its "neighbouring villages" (same-district) row.
final villageDetailProvider = FutureProvider.autoDispose
    .family<VillageModel, String>((ref, id) async {
      return ref.watch(villagesRepositoryProvider).detail(id);
    });

final nearbyVillagesProvider = FutureProvider.autoDispose
    .family<List<VillageModel>, VillageModel>((ref, village) async {
      return ref
          .watch(villagesRepositoryProvider)
          .nearbyInDistrict(village.district, excludeId: village.id);
    });
