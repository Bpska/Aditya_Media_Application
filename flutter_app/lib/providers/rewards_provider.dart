import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../data/models/rewards_model.dart';
import 'app_providers.dart';

final streakProvider = FutureProvider.autoDispose<StreakModel>((ref) {
  return ref.watch(rewardsRepositoryProvider).streak();
});

final referralProvider = FutureProvider.autoDispose<ReferralModel>((ref) {
  return ref.watch(rewardsRepositoryProvider).referral();
});

final rewardsCatalogProvider =
    FutureProvider.autoDispose<List<Map<String, dynamic>>>((ref) {
      return ref.watch(rewardsRepositoryProvider).rewardsCatalog();
    });

final myRedemptionsProvider =
    FutureProvider.autoDispose<List<Map<String, dynamic>>>((ref) {
      return ref.watch(rewardsRepositoryProvider).myRedemptions();
    });
