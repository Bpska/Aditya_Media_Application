import '../../core/theme/stitch_icons.dart';

import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/theme/app_colors.dart';
import '../../core/config/env.dart';
import '../../data/models/insurance_model.dart';
import '../../providers/insurance_provider.dart';
import '../../providers/auth_controller.dart';
import '../../widgets/design_widgets.dart';
import 'kyc_form_sheet.dart';

class InsuranceScreen extends ConsumerStatefulWidget {
  const InsuranceScreen({super.key});
  @override
  ConsumerState<InsuranceScreen> createState() => _InsuranceScreenState();
}

class _InsuranceScreenState extends ConsumerState<InsuranceScreen> {
  String _plan = 'gold';
  late final AppLifecycleListener _lifecycle;
  bool _expanded = false;
  @override
  void initState() {
    super.initState();
    _lifecycle = AppLifecycleListener(
      onResume: () {
        if (ModalRoute.isCurrentOf(context) == true) _refresh();
      },
    );
  }

  @override
  void dispose() {
    _lifecycle.dispose();
    super.dispose();
  }

  Future<void> _refresh() async {
    ref.invalidate(insurancePlansProvider);
    if (ref.read(authControllerProvider).user != null) {
      await ref.read(insuranceProvider.notifier).loadMyPolicy();
    }
  }

  void _apply(InsurancePlan plan) {
    if (ref.read(authControllerProvider).isGuest) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Sign in to apply for insurance.')),
      );
      return;
    }
    showKycFormSheet(context, plan);
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(authControllerProvider).isGuest
        ? const InsuranceState()
        : ref.watch(insuranceProvider);
    final catalog = ref.watch(insurancePlansProvider);
    final plans = catalog.value ?? kInsurancePlans;
    final selected =
        plans.where((plan) => plan.id == _plan).firstOrNull ??
        plans.firstOrNull;
    final maxCover = plans.fold<int>(
      0,
      (amount, plan) => plan.coverAmount > amount ? plan.coverAmount : amount,
    );
    final money = NumberFormat.decimalPattern('en_IN');
    final p = state.policy;
    final t = Theme.of(context).textTheme;
    return Scaffold(
      appBar: DesignHeader(
        'Insurance Benefit',
        dark: true,
        actions: [
          IconButton(
            tooltip: 'Helpline',
            onPressed: () async {
              const phone = String.fromEnvironment('SUPPORT_PHONE');
              await launchUrl(
                phone.isEmpty
                    ? Uri(scheme: 'mailto', path: Env.supportEmail)
                    : Uri(scheme: 'tel', path: phone),
              );
            },
            icon: const Icon(StitchIcons.call, size: 20),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _refresh,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.only(bottom: 48),
          children: [
            Container(
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [AppColors.brownDeep, AppColors.brown, Color(0xFF0057C2)],
                ),
              ),
              padding: const EdgeInsets.fromLTRB(16, 18, 16, 20),
              child: Row(
                children: [
                  Container(
                    width: 48,
                    height: 48,
                    decoration: BoxDecoration(
                      color: AppColors.amber.withValues(alpha: 0.20),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(
                        color: AppColors.amber.withValues(alpha: 0.45),
                      ),
                    ),
                    child: const Icon(
                      StitchIcons.verified_user,
                      size: 26,
                      fill: 1,
                      color: AppColors.amber,
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Your Safety, Our Priority',
                          style: t.titleLarge?.copyWith(
                            color: Colors.white,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          'Jatra Kalyan Bima coverage for registered artists',
                          style: t.bodySmall?.copyWith(
                            color: Colors.white.withValues(alpha: .88),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: DesignCard(
                border: true,
                color: Theme.of(context).scaffoldBackgroundColor,
                padding: const EdgeInsets.all(24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(
                      'COVERAGE UP TO',
                      style: t.labelSmall?.copyWith(color: AppColors.muted),
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 4),
                    Text(
                      maxCover == 0 ? '—' : '₹${money.format(maxCover)}',
                      style: t.displaySmall?.copyWith(color: AppColors.crimson),
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'For all verified actors & stage crew',
                      style: t.bodySmall,
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 16),
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: AppColors.card,
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: Row(
                        children: [
                          CircleAvatar(
                            radius: 18,
                            backgroundColor: p?.isActive == true
                                ? AppColors.success
                                : AppColors.amber,
                            child: Icon(
                              p?.isActive == true
                                  ? StitchIcons.check
                                  : StitchIcons.verified_user,
                              size: 20,
                              color: AppColors.ink,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  p == null
                                      ? 'Choose your cover'
                                      : p.isActive
                                      ? 'Insurance Active'
                                      : p.isRejected
                                      ? 'Application Rejected'
                                      : 'Insurance Applied',
                                  style: t.titleMedium,
                                ),
                                Text(
                                  p == null
                                      ? 'Select a plan to begin'
                                      : p.isActive
                                      ? 'Your policy is active'
                                      : p.isRejected
                                      ? 'Coverage was declined'
                                      : 'Application is under review',
                                  style: t.bodySmall,
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),
                    DesignButton(
                      p == null
                          ? 'Apply for Coverage'
                          : 'Track Application Status',
                      icon: StitchIcons.arrow_forward,
                      onPressed: p == null
                          ? selected == null || catalog.asData == null
                                ? null
                                : () => _apply(selected)
                          : () {
                              setState(() => _expanded = !_expanded);
                              _refresh();
                            },
                    ),
                    if (_expanded && p != null) ...[
                      const SizedBox(height: 16),
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: AppColors.card,
                          borderRadius: BorderRadius.circular(16),
                        ),
                        child: Column(
                          children: [
                            for (final item in [
                              (
                                'Application Submitted',
                                'Done',
                                AppColors.success,
                              ),
                              (
                                'Artist ID Verification',
                                p.isActive
                                    ? 'Verified'
                                    : p.isRejected
                                    ? 'Declined'
                                    : 'In Progress',
                                AppColors.crimson,
                              ),
                              (
                                'Policy Card Issuance',
                                p.isActive
                                    ? 'Issued'
                                    : p.isRejected
                                    ? 'Declined'
                                    : 'Pending',
                                AppColors.muted,
                              ),
                            ])
                              Padding(
                                padding: const EdgeInsets.symmetric(
                                  vertical: 4,
                                ),
                                child: Row(
                                  children: [
                                    Expanded(
                                      child: Text(item.$1, style: t.labelSmall),
                                    ),
                                    Text(
                                      item.$2,
                                      style: t.bodySmall?.copyWith(
                                        color: item.$3,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                          ],
                        ),
                      ),
                    ],
                    const SizedBox(height: 16),
                    const Divider(height: 1, color: AppColors.outline),
                    const SizedBox(height: 12),
                    for (int i = 0; i < 2; i++) ...[
                      if (i > 0) const SizedBox(height: 8),
                      Row(
                        children: [
                          const Icon(
                            StitchIcons.check_circle,
                            size: 18,
                            fill: 1,
                            color: AppColors.success,
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              [
                                'Financial security for your family',
                                'Cashless medical & stage injury support',
                              ][i],
                              style: t.bodyMedium,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ],
                ),
              ),
            ),
            const SizedBox(height: 24),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const SectionHeading('Available Plans'),
                  const SizedBox(height: 12),
                  if (catalog.hasError)
                    TextButton(
                      onPressed: _refresh,
                      child: const Text('Could not load current plans. Retry'),
                    ),
                  if (catalog.asData != null && plans.isEmpty)
                    const Text('No plans are currently available.'),
                  for (final (i, plan) in plans.indexed) ...[
                    if (i > 0) const SizedBox(height: 8),
                    Material(
                      color: AppColors.card,
                      clipBehavior: Clip.antiAlias,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(24),
                        side: plan.id == selected?.id
                            ? const BorderSide(color: AppColors.amber, width: 2)
                            : BorderSide.none,
                      ),
                      child: InkWell(
                        onTap: () => setState(() => _plan = plan.id),
                        child: Padding(
                          padding: EdgeInsets.all(
                            plan.id == selected?.id ? 18 : 16,
                          ),
                          child: Row(
                            children: [
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Wrap(
                                      spacing: 8,
                                      crossAxisAlignment:
                                          WrapCrossAlignment.center,
                                      children: [
                                        Text(
                                          '${plan.nameEnglish} Plan',
                                          style: t.titleMedium,
                                        ),
                                        if (plan.isPopular)
                                          Text(
                                            'Recommended',
                                            style: t.labelSmall?.copyWith(
                                              color: AppColors.crimson,
                                            ),
                                          ),
                                      ],
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      '₹${money.format(plan.coverAmount)} ${plan.description ?? 'cover'}',
                                      style: t.bodySmall,
                                    ),
                                  ],
                                ),
                              ),
                              const SizedBox(width: 8),
                              Text(
                                '₹${NumberFormat.decimalPattern('en_US').format(plan.yearlyPremium)}/yr',
                                style: t.titleMedium?.copyWith(
                                  color: AppColors.brown,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
            if (p?.isActive == true) ...[
              const SizedBox(height: 24),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: DesignCard(
                  color: AppColors.brown,
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'DIGITAL POLICY',
                              style: t.labelSmall?.copyWith(
                                color: AppColors.amber,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              p!.policyNumber,
                              style: t.titleMedium?.copyWith(
                                color: Colors.white,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              'Valid thru ${p.validUntil}',
                              style: t.bodySmall?.copyWith(
                                color: Colors.white.withValues(alpha: .85),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 12),
                      Container(
                        width: 56,
                        height: 56,
                        decoration: BoxDecoration(
                          color: AppColors.n50,
                          borderRadius: BorderRadius.circular(16),
                        ),
                        child: const Icon(
                          StitchIcons.qr_code_2,
                          size: 40,
                          color: AppColors.ink,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
