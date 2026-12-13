import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/theme/app_colors.dart';
import '../../core/theme/app_spacing.dart';
import '../../providers/app_providers.dart';
import '../../providers/auth_controller.dart';
import '../../widgets/async_views.dart';
import '../../widgets/design_widgets.dart';

class _SubPlan {
  const _SubPlan({
    required this.id,
    required this.code,
    required this.name,
    required this.priceInr,
    required this.durationDays,
    this.description,
    this.features = const [],
  });

  final String id;
  final String code;
  final String name;
  final int priceInr;
  final int durationDays;
  final String? description;
  final List<String> features;

  factory _SubPlan.fromJson(Map<String, dynamic> j) => _SubPlan(
    id: j['id'] as String? ?? '',
    code: j['code'] as String? ?? '',
    name: j['name'] as String? ?? '',
    priceInr: (j['priceInr'] as num?)?.toInt() ?? 0,
    durationDays: (j['durationDays'] as num?)?.toInt() ?? 30,
    description: j['description'] as String?,
    features: (j['features'] as List<dynamic>? ?? []).map((e) => '$e').toList(),
  );
}

class SubscriptionScreen extends ConsumerStatefulWidget {
  const SubscriptionScreen({super.key});

  @override
  ConsumerState<SubscriptionScreen> createState() => _SubscriptionScreenState();
}

class _SubscriptionScreenState extends ConsumerState<SubscriptionScreen> {
  List<_SubPlan> _plans = [];
  String? _activePlanId;
  DateTime? _expiresAt;
  bool _loading = true;
  String? _busyId;
  String? _error;

  @override
  void initState() {
    super.initState();
    Future.microtask(_load);
  }

  Future<void> _load() async {
    if (!mounted) return;
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final repo = ref.read(financeRepositoryProvider);
      final signedIn =
          ref.read(authControllerProvider).status == AuthStatus.authenticated;
      final account = signedIn
          ? repo.mySubscription()
          : Future<Map<String, dynamic>?>.value();
      final (rawPlans, myData) = await (repo.activePlans(), account).wait;
      final plans = rawPlans.map(_SubPlan.fromJson).toList();
      final activeId = myData?['planId'] as String?;
      final expires = DateTime.tryParse(myData?['expiresAt'] as String? ?? '')
          ?.toLocal();
      if (!mounted) return;
      setState(() {
        _plans = plans;
        _activePlanId = activeId;
        _expiresAt = expires;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'Could not load subscription plans.';
      });
    }
  }

  Future<void> _subscribe(_SubPlan plan) async {
    if (ref.read(authControllerProvider).status != AuthStatus.authenticated) {
      context.push('/login');
      return;
    }
    if (_busyId != null) return;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('Activate ${plan.name}?'),
        content: Text(
          'This plan lasts ${plan.durationDays} days. No payment will be taken. Activating it replaces your current plan.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Activate'),
          ),
        ],
      ),
    );
    if (!mounted || confirmed != true || _busyId != null) return;
    setState(() => _busyId = plan.id);
    try {
      await ref.read(financeRepositoryProvider).subscribe(plan.id);
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text('${plan.name} is active')));
      await _load();
      if (!mounted) return;
      try {
        await ref.read(authControllerProvider.notifier).refreshProfile();
      } catch (_) {
        // Activation and status are confirmed by the subscription endpoint.
      }
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(e.toString())));
    } finally {
      if (mounted) setState(() => _busyId = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Scaffold(
      appBar: const DesignHeader('Aditya Media Plus'),
      body: _loading
          ? const LoadingView()
          : _error != null
          ? ErrorView(message: _error!, onRetry: _load)
          : RefreshIndicator(
              onRefresh: _load,
              child: ListView.separated(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.all(AppSpacing.lg),
                itemCount: _plans.isEmpty ? 2 : _plans.length + 1,
                separatorBuilder: (_, _) =>
                    const SizedBox(height: AppSpacing.md),
                itemBuilder: (context, i) {
                  if (i == 0) {
                    return const DesignCard(
                      child: ListTile(
                        contentPadding: EdgeInsets.zero,
                        leading: Icon(Icons.workspace_premium_outlined),
                        title: Text('Demo subscriptions'),
                        subtitle: Text(
                          'Try a plan without a payment. Listed prices are for reference.',
                        ),
                      ),
                    );
                  }
                  if (_plans.isEmpty) {
                    return const EmptyView(
                      message: 'No plans are available right now',
                    );
                  }
                  final plan = _plans[i - 1];
                  final isCurrent = _activePlanId == plan.id;
                  return DesignCard(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Expanded(
                              child: Text(plan.name, style: t.titleMedium),
                            ),
                            const SizedBox(width: 10),
                            Text(
                              plan.priceInr == 0 ? 'Free' : '₹${plan.priceInr}',
                              style: t.titleLarge?.copyWith(
                                color: AppColors.brown,
                              ),
                            ),
                          ],
                        ),
                        Text('${plan.durationDays} days', style: t.labelMedium),
                        if (plan.description != null) ...[
                          const SizedBox(height: AppSpacing.xs),
                          Text(plan.description!, style: t.bodyMedium),
                        ],
                        const SizedBox(height: AppSpacing.md),
                        for (final f in plan.features)
                          Padding(
                            padding: const EdgeInsets.only(bottom: 4),
                            child: Row(
                              children: [
                                const Icon(
                                  Icons.check_circle_outline,
                                  size: 16,
                                  color: AppColors.success,
                                ),
                                const SizedBox(width: 6),
                                Expanded(child: Text(f, style: t.bodySmall)),
                              ],
                            ),
                          ),
                        const SizedBox(height: AppSpacing.md),
                        SizedBox(
                          width: double.infinity,
                          child: FilledButton(
                            onPressed: isCurrent || _busyId != null
                                ? null
                                : () => _subscribe(plan),
                            child: _busyId == plan.id
                                ? const SizedBox(
                                    width: 18,
                                    height: 18,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                      color: Colors.white,
                                    ),
                                  )
                                : Text(
                                    isCurrent
                                        ? 'Active${_expiresAt != null ? " · until ${MaterialLocalizations.of(context).formatShortDate(_expiresAt!)}" : ""}'
                                        : plan.priceInr == 0
                                        ? 'Activate free plan'
                                        : 'Activate demo',
                                  ),
                          ),
                        ),
                      ],
                    ),
                  );
                },
              ),
            ),
    );
  }
}
