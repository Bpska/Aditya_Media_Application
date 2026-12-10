import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../providers/app_providers.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_spacing.dart';
import '../../widgets/app_logo.dart';

/// Language picker — spec section 2: cream bg, sun logo centered top, a
/// bottom-sheet (rounded top corners) with 3 radio cards (Odia pre-selected)
/// and a full-width amber Continue button pinned to the bottom of the sheet.
class LanguageScreen extends ConsumerWidget {
  const LanguageScreen({super.key});

  static const _langs = [
    (
      code: 'od',
      native: 'ଓଡ଼ିଆ',
      english: 'Odia',
      icon: Icons.menu_book_rounded,
    ),
    (
      code: 'en',
      native: 'English',
      english: 'English',
      icon: Icons.language_rounded,
    ),
    (
      code: 'hi',
      native: 'हिन्दी',
      english: 'Hindi',
      icon: Icons.translate_rounded,
    ),
  ];

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final selected = ref.watch(languageProvider);
    final t = Theme.of(context).textTheme;
    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            const SizedBox(height: AppSpacing.xxl),
            const AppLogo(fontSize: 28),
            const Spacer(),
            // Bottom sheet: rounded top corners, title + radio cards + CTA.
            Container(
              width: double.infinity,
              padding: const EdgeInsets.fromLTRB(
                AppSpacing.xl,
                AppSpacing.xl,
                AppSpacing.xl,
                AppSpacing.lg,
              ),
              decoration: BoxDecoration(
                color: AppColors.n0,
                borderRadius: const BorderRadius.vertical(
                  top: Radius.circular(AppSpacing.rLg),
                ),
                border: Border(
                  top: BorderSide(
                    color: Theme.of(context).colorScheme.outline
                        .withValues(alpha: 0.45),
                  ),
                ),
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  Container(
                    width: 40,
                    height: 4,
                    margin: const EdgeInsets.only(bottom: AppSpacing.lg),
                    decoration: BoxDecoration(
                      color: Theme.of(context).colorScheme.outline
                          .withValues(alpha: 0.5),
                      borderRadius: BorderRadius.circular(AppSpacing.rPill),
                    ),
                  ),
                  Text(
                    'ଭାଷା ବାଛନ୍ତୁ',
                    textAlign: TextAlign.center,
                    style: t.titleLarge,
                  ),
                  Text(
                    'Select Language / भाषा चुनें',
                    textAlign: TextAlign.center,
                    style: t.bodySmall,
                  ),
                  const SizedBox(height: AppSpacing.lg),
                  ..._langs.map((l) {
                    final isSel = selected == l.code;
                    return Padding(
                      padding: const EdgeInsets.only(bottom: AppSpacing.md),
                      child: InkWell(
                        borderRadius: BorderRadius.circular(AppSpacing.rMd),
                        onTap: () => ref
                            .read(languageProvider.notifier)
                            .setLanguage(l.code),
                        child: Container(
                          padding: const EdgeInsets.all(AppSpacing.lg),
                          decoration: BoxDecoration(
                            color: isSel
                                ? AppColors.amber.withValues(alpha: 0.10)
                                : Theme.of(context).colorScheme.surface,
                            borderRadius: BorderRadius.circular(AppSpacing.rMd),
                            border: Border.all(
                              color: isSel
                                  ? AppColors.amber
                                  : Theme.of(context).colorScheme.outline
                                        .withValues(alpha: 0.4),
                              width: isSel ? 1.8 : 1,
                            ),
                          ),
                          child: Row(
                            children: [
                              Container(
                                width: 36,
                                height: 36,
                                decoration: BoxDecoration(
                                  color: AppColors.brown.withValues(
                                    alpha: 0.10,
                                  ),
                                  borderRadius: BorderRadius.circular(
                                    AppSpacing.rSm,
                                  ),
                                ),
                                alignment: Alignment.center,
                                child: Icon(
                                  l.icon,
                                  size: 18,
                                  color: AppColors.brown,
                                ),
                              ),
                              const SizedBox(width: AppSpacing.md),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(l.native, style: t.titleMedium),
                                    Text(l.english, style: t.bodySmall),
                                  ],
                                ),
                              ),
                              Icon(
                                isSel
                                    ? Icons.check_circle_rounded
                                    : Icons.circle_outlined,
                                color: isSel
                                    ? AppColors.amber
                                    : Theme.of(context).colorScheme.outline,
                              ),
                            ],
                          ),
                        ),
                      ),
                    );
                  }),
                  const SizedBox(height: AppSpacing.sm),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton(
                      style: FilledButton.styleFrom(
                        backgroundColor: AppColors.amber,
                        foregroundColor: AppColors.ink,
                      ),
                      onPressed: () => context.go('/login'),
                      child: const Text('ଆଗକୁ ବଢ଼ନ୍ତୁ / Continue'),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
