import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/network/dio_client.dart';
import '../data/models/insurance_model.dart';
import 'auth_controller.dart';
import 'app_providers.dart';

final insurancePlansProvider = FutureProvider.autoDispose<List<InsurancePlan>>((
  ref,
) async {
  final response = await ref
      .watch(dioClientProvider)
      .dio
      .get('/insurance/plans');
  return (DioClient.unwrap(response) as List)
      .map((item) => InsurancePlan.fromJson(item as Map<String, dynamic>))
      .toList();
});

class InsuranceState {
  const InsuranceState({
    this.roleFilter,
    this.kyc = const KycFormData(),
    this.submitting = false,
    this.policy,
    this.error,
  });

  final ArtistRole? roleFilter;
  final KycFormData kyc;
  final bool submitting;
  final DigitalPolicyCard? policy;
  final String? error;

  InsuranceState copyWith({
    ArtistRole? roleFilter,
    bool clearRoleFilter = false,
    KycFormData? kyc,
    bool? submitting,
    DigitalPolicyCard? policy,
    String? error,
    bool clearError = false,
  }) {
    return InsuranceState(
      roleFilter: clearRoleFilter ? null : (roleFilter ?? this.roleFilter),
      kyc: kyc ?? this.kyc,
      submitting: submitting ?? this.submitting,
      policy: policy ?? this.policy,
      error: clearError ? null : (error ?? this.error),
    );
  }
}

class InsuranceNotifier extends Notifier<InsuranceState> {
  @override
  InsuranceState build() {
    final userId = ref.watch(
      authControllerProvider.select((auth) => auth.user?.id),
    );
    if (userId != null) Future.microtask(loadMyPolicy);
    return const InsuranceState();
  }

  Future<void> loadMyPolicy() async {
    if (!ref.mounted) return;
    final userId = ref.read(authControllerProvider).user?.id;
    if (userId == null) return;
    try {
      final res = await ref
          .read(dioClientProvider)
          .dio
          .get<Map<String, dynamic>>('/insurance/me');
      final data = res.data?['data'] as Map<String, dynamic>? ?? res.data;
      final latest = data?['latest'] as Map<String, dynamic>?;
      if (latest == null ||
          !ref.mounted ||
          ref.read(authControllerProvider).user?.id != userId) {
        return;
      }
      state = state.copyWith(
        policy: DigitalPolicyCard(
          policyNumber: latest['policyNumber'] as String,
          planId: latest['planId'] as String,
          validUntil: latest['validUntil'] as String,
          isActive: latest['status'] == 'active',
          isRejected: latest['status'] == 'rejected',
          emergencyHelpline: const String.fromEnvironment('SUPPORT_PHONE'),
        ),
      );
    } catch (_) {
      // Ignore unauthenticated/offline initial load
    }
  }

  void setRoleFilter(ArtistRole? role) {
    if (role == null || state.roleFilter == role) {
      state = state.copyWith(clearRoleFilter: true);
    } else {
      state = state.copyWith(roleFilter: role);
    }
  }

  void updateKyc(KycFormData Function(KycFormData) update) {
    state = state.copyWith(kyc: update(state.kyc), clearError: true);
  }

  void resetKyc() {
    state = state.copyWith(kyc: const KycFormData(), clearError: true);
  }

  Future<void> submitKyc(InsurancePlan plan) async {
    if (!state.kyc.isValid || state.submitting) return;
    final userId = ref.read(authControllerProvider).user?.id;
    if (userId == null) return;
    state = state.copyWith(submitting: true, clearError: true);
    try {
      final res = await ref
          .read(dioClientProvider)
          .dio
          .post<Map<String, dynamic>>(
            '/insurance/kyc',
            data: {
              'planId': plan.id,
              'fullName': state.kyc.fullName.trim(),
              'aadhaarNumber': state.kyc.aadhaarNumber.trim(),
              'team': state.kyc.team,
              'artistRole': state.kyc.role?.name,
              'nomineeName': state.kyc.nomineeName.trim(),
              'nomineeRelation': state.kyc.nomineeRelation.trim(),
              'dpdpConsent': state.kyc.dpdpConsent,
            },
          );
      final created = DioClient.unwrap(res) as Map<String, dynamic>;
      if (!ref.mounted || ref.read(authControllerProvider).user?.id != userId) {
        return;
      }
      state = state.copyWith(
        submitting: false,
        policy: DigitalPolicyCard(
          policyNumber: created['policyNumber'] as String,
          planId: created['planId'] as String,
          validUntil: created['validUntil'] as String,
          isActive: created['status'] == 'active',
          isRejected: created['status'] == 'rejected',
          emergencyHelpline: const String.fromEnvironment('SUPPORT_PHONE'),
        ),
      );
    } catch (e) {
      if (ref.mounted && ref.read(authControllerProvider).user?.id == userId) {
        state = state.copyWith(
          submitting: false,
          error: DioClient.toApiException(e).message,
        );
      }
    }
  }
}

final insuranceProvider = NotifierProvider<InsuranceNotifier, InsuranceState>(
  InsuranceNotifier.new,
);
