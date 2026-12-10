// Submits through the existing /insurance/kyc API.
import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/theme/app_colors.dart';
import '../../core/theme/app_spacing.dart';
import '../../data/models/insurance_model.dart';
import '../../providers/insurance_provider.dart';

/// Screen 18 — "KYC ତଥ୍ୟ ଦିଅନ୍ତୁ" bottom-sheet modal.
/// Collects the selected plan application and reports server validation errors.
Future<void> showKycFormSheet(BuildContext context, InsurancePlan plan) {
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    builder: (context) => _KycFormSheet(plan: plan),
  );
}

class _KycFormSheet extends ConsumerStatefulWidget {
  const _KycFormSheet({required this.plan});
  final InsurancePlan plan;

  @override
  ConsumerState<_KycFormSheet> createState() => _KycFormSheetState();
}

class _KycFormSheetState extends ConsumerState<_KycFormSheet> {
  final _nameCtrl = TextEditingController();
  final _aadhaarCtrl = TextEditingController();
  final _nomineeNameCtrl = TextEditingController();
  final _nomineeRelationCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    // Start each KYC attempt from a clean form.
    Future.microtask(() {
      if (mounted) {
        ref.read(insuranceProvider.notifier).resetKyc();
      }
    });
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _aadhaarCtrl.dispose();
    _nomineeNameCtrl.dispose();
    _nomineeRelationCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final plan = widget.plan;
    final state = ref.watch(insuranceProvider);
    final kyc = state.kyc;
    final t = Theme.of(context).textTheme;
    final notifier = ref.read(insuranceProvider.notifier);

    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
      child: DraggableScrollableSheet(
        initialChildSize: 0.9,
        minChildSize: 0.5,
        maxChildSize: 0.95,
        expand: false,
        builder: (context, scrollController) {
          return Container(
            decoration: BoxDecoration(
              color: Theme.of(context).scaffoldBackgroundColor,
              borderRadius: const BorderRadius.vertical(
                top: Radius.circular(AppSpacing.rLg),
              ),
            ),
            padding: const EdgeInsets.fromLTRB(
              AppSpacing.xl,
              AppSpacing.lg,
              AppSpacing.xl,
              AppSpacing.xl,
            ),
            child: ListView(
              controller: scrollController,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('KYC ତଥ୍ୟ ଦିଅନ୍ତୁ', style: t.titleLarge),
                          const SizedBox(height: AppSpacing.xs),
                          Text(
                            '${plan.nameOdia} / ${plan.nameEnglish} · ₹${plan.yearlyPremium}/yr',
                            style: t.bodyMedium?.copyWith(
                              color: AppColors.brown,
                            ),
                          ),
                        ],
                      ),
                    ),
                    IconButton(
                      icon: const Icon(Icons.close_rounded),
                      onPressed: () => Navigator.of(context).pop(),
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.xl),

                // Full name (Aadhaar-matching)
                Text('ପୂରା ନାମ (Aadhaar ଅନୁସାରେ)', style: t.labelLarge),
                const SizedBox(height: AppSpacing.sm),
                TextField(
                  controller: _nameCtrl,
                  decoration: const InputDecoration(
                    hintText: 'ଆପଣଙ୍କ ପୂରା ନାମ',
                  ),
                  onChanged: (v) =>
                      notifier.updateKyc((k) => k.copyWith(fullName: v)),
                ),
                const SizedBox(height: AppSpacing.lg),

                // Aadhaar / ID number
                Text('Aadhaar / ID ନମ୍ବର', style: t.labelLarge),
                const SizedBox(height: AppSpacing.sm),
                TextField(
                  controller: _aadhaarCtrl,
                  keyboardType: TextInputType.number,
                  decoration: const InputDecoration(hintText: 'XXXX XXXX XXXX'),
                  onChanged: (v) =>
                      notifier.updateKyc((k) => k.copyWith(aadhaarNumber: v)),
                ),
                const SizedBox(height: AppSpacing.lg),

                // Team selection dropdown
                Text('ଦଳ ବାଛନ୍ତୁ', style: t.labelLarge),
                const SizedBox(height: AppSpacing.sm),
                DropdownButtonFormField<String>(
                  initialValue: kyc.team,
                  isExpanded: true,
                  hint: const Text('ଦଳ ବାଛନ୍ତୁ'),
                  items: [
                    for (final team in kMockTeams)
                      DropdownMenuItem(value: team, child: Text(team)),
                  ],
                  onChanged: (v) =>
                      notifier.updateKyc((k) => k.copyWith(team: v)),
                ),
                const SizedBox(height: AppSpacing.lg),

                // Role chip-selector
                Text('ଭୂମିକା', style: t.labelLarge),
                const SizedBox(height: AppSpacing.sm),
                Wrap(
                  spacing: AppSpacing.sm,
                  runSpacing: AppSpacing.sm,
                  children: [
                    for (final role in ArtistRole.values)
                      ChoiceChip(
                        label: Text(role.labelOdia),
                        selected: kyc.role == role,
                        selectedColor: AppColors.amber.withValues(alpha: 0.25),
                        onSelected: (_) =>
                            notifier.updateKyc((k) => k.copyWith(role: role)),
                      ),
                  ],
                ),
                const SizedBox(height: AppSpacing.lg),

                // Nominee name + relation
                Text('ନମିନୀ ନାମ', style: t.labelLarge),
                const SizedBox(height: AppSpacing.sm),
                TextField(
                  controller: _nomineeNameCtrl,
                  decoration: const InputDecoration(hintText: 'ନମିନୀଙ୍କ ନାମ'),
                  onChanged: (v) =>
                      notifier.updateKyc((k) => k.copyWith(nomineeName: v)),
                ),
                const SizedBox(height: AppSpacing.lg),
                Text('ସମ୍ପର୍କ', style: t.labelLarge),
                const SizedBox(height: AppSpacing.sm),
                TextField(
                  controller: _nomineeRelationCtrl,
                  decoration: const InputDecoration(
                    hintText: 'ଯଥା: ପତ୍ନୀ, ପୁଅ, ଝିଅ',
                  ),
                  onChanged: (v) =>
                      notifier.updateKyc((k) => k.copyWith(nomineeRelation: v)),
                ),
                const SizedBox(height: AppSpacing.xl),

                // DPDP consent checkbox — exact wording from spec.
                InkWell(
                  onTap: () => notifier.updateKyc(
                    (k) => k.copyWith(dpdpConsent: !k.dpdpConsent),
                  ),
                  borderRadius: BorderRadius.circular(AppSpacing.rMd),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      vertical: AppSpacing.xs,
                    ),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Checkbox(
                          value: kyc.dpdpConsent,
                          onChanged: (v) => notifier.updateKyc(
                            (k) => k.copyWith(dpdpConsent: v ?? false),
                          ),
                        ),
                        Expanded(
                          child: Padding(
                            padding: const EdgeInsets.only(top: AppSpacing.md),
                            child: Text(
                              'ଆପଣଙ୍କ ତଥ୍ୟ DPDP ଆଇନ ଅନୁସାରେ ସୁରକ୍ଷିତ ରହିବ',
                              style: t.bodyMedium,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: AppSpacing.xl),

                if (state.error != null) ...[
                  Text(
                    state.error!,
                    style: t.bodySmall?.copyWith(color: AppColors.error),
                  ),
                  const SizedBox(height: 12),
                ],
                // Submit
                SizedBox(
                  width: double.infinity,
                  child: FilledButton(
                    style: FilledButton.styleFrom(
                      backgroundColor: AppColors.success,
                      minimumSize: const Size.fromHeight(52),
                    ),
                    onPressed: (kyc.isValid && !state.submitting)
                        ? () async {
                            await notifier.submitKyc(plan);
                            if (!context.mounted) return;
                            if (ref.read(insuranceProvider).error != null) {
                              return;
                            }
                            Navigator.of(context).pop();
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                content: Text('ଆପଣଙ୍କ ଆବେଦନ ଦାଖଲ ହୋଇଛି'),
                              ),
                            );
                          }
                        : null,
                    child: state.submitting
                        ? const SizedBox(
                            width: 20,
                            height: 20,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: Colors.white,
                            ),
                          )
                        : const Text('ଦାଖଲ କରି ଦେଖ ବିଅନ୍ତୁ'),
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}
