import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_spacing.dart';
import '../../providers/app_providers.dart';
import '../../providers/auth_controller.dart';
import '../../widgets/async_views.dart';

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
  String? _expiresAt;
  bool _loading = true;
  String? _busyId;
  String? _error;

  @override
  void initState() {
    super.initState();
    Future.microtask(_load);
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final repo = ref.read(financeRepositoryProvider);
      final rawPlans = await repo.activePlans();
      final plans = rawPlans.map(_SubPlan.fromJson).toList();

      String? activeId;
      String? expires;
      if (ref.read(authControllerProvider).status == AuthStatus.authenticated) {
        final myData = await repo.mySubscription();
        activeId = myData?['planId'] as String?;
        expires = myData?['expiresAt'] as String?;
      }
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
    setState(() => _busyId = plan.id);
    try {
      await ref.read(financeRepositoryProvider).subscribe(plan.id);
      await ref.read(authControllerProvider.notifier).bootstrap();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Subscribed to ${plan.name}')),
      );
      await _load();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString())));
    } finally {
      if (mounted) setState(() => _busyId = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Scaffold(
      appBar: AppBar(title: const Text('Aditya Media Plus')),
      body: _loading
          ? const LoadingView()
          : _error != null
              ? ErrorView(message: _error!, onRetry: _load)
              : ListView.separated(
                  padding: const EdgeInsets.all(AppSpacing.lg),
                  itemCount: _plans.length,
                  separatorBuilder: (_, _) => const SizedBox(height: AppSpacing.md),
                  itemBuilder: (context, i) {
                    final plan = _plans[i];
                    final isCurrent = _activePlanId == plan.id;
                    return Card(
                      child: Padding(
                        padding: const EdgeInsets.all(AppSpacing.lg),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(plan.name, style: t.titleMedium),
                                Text(
                                  plan.priceInr == 0 ? 'Free' : '₹${plan.priceInr}',
                                  style: t.titleLarge?.copyWith(color: AppColors.brown),
                                ),
                              ],
                            ),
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
                                    const Icon(Icons.check_circle_outline, size: 16, color: AppColors.success),
                                    const SizedBox(width: 6),
                                    Expanded(child: Text(f, style: t.bodySmall)),
                                  ],
                                ),
                              ),
                            const SizedBox(height: AppSpacing.md),
                            SizedBox(
                              width: double.infinity,
                              child: FilledButton(
                                onPressed: isCurrent || _busyId != null ? null : () => _subscribe(plan),
                                child: _busyId == plan.id
                                    ? const SizedBox(
                                        width: 18,
                                        height: 18,
                                        child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                                      )
                                    : Text(
                                        isCurrent
                                            ? 'Active${_expiresAt != null ? " (${_expiresAt!.substring(0, 10)})" : ""}'
                                            : 'Choose ${plan.name}',
                                      ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
    );
  }
}
