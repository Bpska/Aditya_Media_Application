import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/theme/app_colors.dart';
import '../../core/theme/app_spacing.dart';
import '../../data/models/village_model.dart';
import '../../providers/app_providers.dart';

/// Screen 11 — "ଗ୍ରାମ ତଥ୍ୟ ସଂଶୋଧନ ପ୍ରସ୍ତାବ" village-correction bottom sheet.
/// Shown from the village-detail screen's "ସଂଶୋଧନ ପ୍ରସ୍ତାବ ଦିଅନ୍ତୁ" button.
Future<void> showVillageCorrectionSheet(
  BuildContext context,
  VillageModel village,
) {
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    builder: (context) => _VillageCorrectionSheet(village: village),
  );
}

class _VillageCorrectionSheet extends ConsumerStatefulWidget {
  const _VillageCorrectionSheet({required this.village});
  final VillageModel village;

  @override
  ConsumerState<_VillageCorrectionSheet> createState() =>
      _VillageCorrectionSheetState();
}

class _VillageCorrectionSheetState
    extends ConsumerState<_VillageCorrectionSheet> {
  String _field = VillageCorrectionField.name;
  final _valueCtrl = TextEditingController();
  final _noteCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController(text: '+91 ');
  bool _submitting = false;

  @override
  void dispose() {
    _valueCtrl.dispose();
    _noteCtrl.dispose();
    _phoneCtrl.dispose();
    super.dispose();
  }

  bool get _isValid =>
      _valueCtrl.text.trim().isNotEmpty && _phoneCtrl.text.trim().length > 4;

  Future<void> _submit() async {
    setState(() => _submitting = true);
    try {
      await ref
          .read(villagesRepositoryProvider)
          .submitCorrection(
            villageId: widget.village.id,
            field: _field,
            suggested: _valueCtrl.text.trim(),
            note: _noteCtrl.text.trim().isEmpty ? null : _noteCtrl.text.trim(),
          );
      if (!mounted) return;
      Navigator.of(context).pop();
      // Success toast — same ScaffoldMessenger.showSnackBar pattern used across the app
      // (rewards check-in, referral apply, KYC submit).
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('ପ୍ରସ୍ତାବ ମିଳିଲା · ଯାଞ୍ଚ ପରେ ଅପଡେଟ୍ ହେବ')),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(e.toString())));
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
      child: DraggableScrollableSheet(
        initialChildSize: 0.75,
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
                      child: Text(
                        'ଗ୍ରାମ ତଥ୍ୟ ସଂଶୋଧନ ପ୍ରସ୍ତାବ',
                        style: t.titleLarge,
                      ),
                    ),
                    IconButton(
                      icon: const Icon(Icons.close_rounded),
                      onPressed: () => Navigator.of(context).pop(),
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.xs),
                Text(
                  widget.village.name,
                  style: t.bodyMedium?.copyWith(color: AppColors.brown),
                ),
                const SizedBox(height: AppSpacing.xl),

                // Field-to-correct segmented selector.
                Text('କେଉଁ ତଥ୍ୟ ଭୁଲ୍?', style: t.labelLarge),
                const SizedBox(height: AppSpacing.sm),
                Wrap(
                  spacing: AppSpacing.sm,
                  runSpacing: AppSpacing.sm,
                  children: [
                    for (final f in VillageCorrectionField.all)
                      ChoiceChip(
                        label: Text(VillageCorrectionField.label(f)),
                        selected: _field == f,
                        selectedColor: AppColors.amber.withValues(alpha: 0.25),
                        onSelected: (_) => setState(() => _field = f),
                      ),
                  ],
                ),
                const SizedBox(height: AppSpacing.lg),

                Text('ସଠିକ୍ ମୂଲ୍ୟ', style: t.labelLarge),
                const SizedBox(height: AppSpacing.sm),
                TextField(
                  controller: _valueCtrl,
                  decoration: const InputDecoration(
                    hintText: 'ସଠିକ୍ ମୂଲ୍ୟ ଲେଖନ୍ତୁ',
                  ),
                  onChanged: (_) => setState(() {}),
                ),
                const SizedBox(height: AppSpacing.lg),

                Text('ଟିପ୍ପଣୀ (ଇଚ୍ଛାଧୀନ)', style: t.labelLarge),
                const SizedBox(height: AppSpacing.sm),
                TextField(
                  controller: _noteCtrl,
                  maxLines: 3,
                  decoration: const InputDecoration(
                    hintText: 'ଅତିରିକ୍ତ ବିବରଣୀ',
                  ),
                ),
                const SizedBox(height: AppSpacing.lg),

                Text('ଫୋନ୍ ନମ୍ବର', style: t.labelLarge),
                const SizedBox(height: AppSpacing.sm),
                TextField(
                  controller: _phoneCtrl,
                  keyboardType: TextInputType.phone,
                  decoration: const InputDecoration(hintText: '+91 XXXXXXXXXX'),
                  onChanged: (_) => setState(() {}),
                ),
                const SizedBox(height: AppSpacing.xl),

                SizedBox(
                  width: double.infinity,
                  child: FilledButton(
                    style: FilledButton.styleFrom(
                      backgroundColor: AppColors.success,
                      minimumSize: const Size.fromHeight(52),
                    ),
                    onPressed: (_isValid && !_submitting) ? _submit : null,
                    child: _submitting
                        ? const SizedBox(
                            width: 20,
                            height: 20,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: Colors.white,
                            ),
                          )
                        : const Text('ପ୍ରସ୍ତାବ ପଠାନ୍ତୁ'),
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
