import '../../core/config/app_language.dart';
import '../../core/theme/stitch_icons.dart';

import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/theme/app_colors.dart';
import '../../providers/app_providers.dart';
import '../../providers/auth_controller.dart';
import '../../providers/engagement_provider.dart';
import '../../providers/rewards_provider.dart';
import '../../data/models/engagement_model.dart';
import '../../widgets/design_widgets.dart';
import '../../widgets/liquid_glass.dart';
import '../../widgets/async_views.dart';

/// Dainika Quiz — 100% free for all users. Opens on the Leaderboard screen
/// showing top users and their streaks with a Play / Claim Daily Quiz CTA.
class QuizScreen extends ConsumerStatefulWidget {
  const QuizScreen({super.key});
  @override
  ConsumerState<QuizScreen> createState() => _QuizScreenState();
}

class _QuizScreenState extends ConsumerState<QuizScreen> {
  bool _started = false;
  String? _selectedCategory;
  int? _selected;
  QuizAnswerResult? _result;
  int _index = 0;
  int _earned = 0;
  int _correct = 0;
  bool _busy = false, _done = false;

  Future<void> _submit(QuizModel quiz) async {
    if (_selected == null || _busy) return;
    if (ref.read(authControllerProvider).isGuest) {
      context.push('/login');
      return;
    }
    setState(() => _busy = true);
    try {
      final result = await ref
          .read(engagementRepositoryProvider)
          .answerQuiz(quiz.id, _selected!);
      if (mounted) {
        setState(() {
          _result = result;
          _selected = result.chosen ?? _selected;
        });
      }
      if (mounted) {
        ref.invalidate(streakProvider);
        ref.invalidate(quizLeaderboardProvider);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final quiz = ref.watch(quizQuestionsProvider);
    final leaderboard = ref.watch(quizLeaderboardProvider);
    final t = Theme.of(context).textTheme;
    final points = ref.watch(authControllerProvider).isGuest
        ? 0
        : ref.watch(streakProvider).asData?.value.points ?? 0;

    return PopScope(
      canPop: !_started,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && _started) {
          setState(() => _started = false);
        }
      },
      child: Scaffold(
      appBar: DesignHeader(
        AppLanguage.text(context, 'Daily Quiz'),
        onBack: _started ? () => setState(() => _started = false) : null,
        actions: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
            decoration: BoxDecoration(
              color: AppColors.card,
              borderRadius: BorderRadius.circular(99),
            ),
            child: Row(
              children: [
                const Icon(
                  StitchIcons.stars,
                  size: 16,
                  color: AppColors.amber,
                  fill: 1,
                ),
                const SizedBox(width: 4),
                Text('$points Pts', style: t.labelSmall),
              ],
            ),
          ),
        ],
      ),
      body: !_started
          ? RefreshIndicator(
              onRefresh: () async {
                ref.invalidate(quizLeaderboardProvider);
                ref.invalidate(quizQuestionsProvider);
              },
              child: ListView(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 112),
                children: [
                  // Top Hero + Play / Claim Daily Quiz CTA (100% Free)
                  Container(
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(24),
                      gradient: const LinearGradient(
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                        colors: [
                          Color(0xFF001F54),
                          Color(0xFF00449E),
                          Color(0xFF0077B6),
                        ],
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: const Color(0xFF00449E).withValues(alpha: 0.28),
                          blurRadius: 22,
                          offset: const Offset(0, 10),
                        ),
                      ],
                    ),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(24),
                      child: Stack(
                        children: [
                          Positioned(
                            top: -32,
                            right: -24,
                            child: Container(
                              width: 130,
                              height: 130,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                color: const Color(0xFF00BAF2).withValues(
                                  alpha: 0.20,
                                ),
                              ),
                            ),
                          ),
                          Padding(
                            padding: const EdgeInsets.all(20),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 10,
                                        vertical: 4,
                                      ),
                                      decoration: BoxDecoration(
                                        color: AppColors.success.withValues(
                                          alpha: 0.24,
                                        ),
                                        borderRadius: BorderRadius.circular(99),
                                        border: Border.all(
                                          color: AppColors.success.withValues(
                                            alpha: 0.7,
                                          ),
                                        ),
                                      ),
                                      child: Text(
                                        AppLanguage.text(
                                          context,
                                          '100% Free for All Users',
                                        ),
                                        style: t.labelSmall?.copyWith(
                                          color: Colors.white,
                                          fontWeight: FontWeight.w700,
                                        ),
                                      ),
                                    ),
                                    const Spacer(),
                                    Container(
                                      padding: const EdgeInsets.all(8),
                                      decoration: BoxDecoration(
                                        shape: BoxShape.circle,
                                        color: Colors.white.withValues(
                                          alpha: 0.14,
                                        ),
                                      ),
                                      child: const Icon(
                                        StitchIcons.emoji_events,
                                        color: AppColors.gold,
                                        size: 24,
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 14),
                                Text(
                                  AppLanguage.text(context, 'Daily Quiz'),
                                  style: t.headlineSmall?.copyWith(
                                    color: Colors.white,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  'Complete today’s daily quiz task, collect bonus points, and climb the Odisha leaderboard.',
                                  style: t.bodySmall?.copyWith(
                                    color: Colors.white.withValues(alpha: 0.88),
                                    height: 1.4,
                                  ),
                                ),
                                const SizedBox(height: 14),
                                Wrap(
                                  spacing: 8,
                                  runSpacing: 8,
                                  children: [
                                    _heroChip(
                                      Icons.bolt_rounded,
                                      'Daily Task',
                                      const Color(0xFFFBBF24),
                                    ),
                                    _heroChip(
                                      Icons.stars_rounded,
                                      'Collect Points',
                                      const Color(0xFF38BDF8),
                                    ),
                                    _heroChip(
                                      Icons.local_fire_department_rounded,
                                      'Build Streak',
                                      const Color(0xFF34D399),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 18),
                                InkWell(
                                  borderRadius: BorderRadius.circular(999),
                                  onTap: () => setState(() {
                                    _index = 0;
                                    _selected = null;
                                    _result = null;
                                    _done = false;
                                    _earned = 0;
                                    _correct = 0;
                                    _started = true;
                                  }),
                                  child: LiquidGlass(
                                    dark: true,
                                    blur: false,
                                    tintOpacity: 0.24,
                                    borderRadius: BorderRadius.circular(999),
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 20,
                                      vertical: 14,
                                    ),
                                    child: Row(
                                      mainAxisAlignment:
                                          MainAxisAlignment.center,
                                      children: [
                                        Text(
                                          AppLanguage.text(
                                            context,
                                            'Play / Claim Daily Quiz',
                                          ),
                                          style: t.titleSmall?.copyWith(
                                            color: Colors.white,
                                            fontWeight: FontWeight.w800,
                                          ),
                                        ),
                                        const SizedBox(width: 8),
                                        const Icon(
                                          StitchIcons.arrow_forward,
                                          color: Colors.white,
                                          size: 18,
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  if (quiz.asData?.value case final allQs?
                      when allQs.any((q) => (q.categoryName ?? '').isNotEmpty)) ...[
                    const SizedBox(height: 18),
                    SectionHeading(AppLanguage.text(context, 'Quiz Categories')),
                    const SizedBox(height: 10),
                    Builder(
                      builder: (context) {
                        final counts = <String, int>{};
                        for (final item in allQs) {
                          final cat = (item.categoryName ?? '').trim();
                          if (cat.isNotEmpty) {
                            counts[cat] = (counts[cat] ?? 0) + 1;
                          }
                        }
                        return Wrap(
                          spacing: 8,
                          runSpacing: 8,
                          children: [
                            ChoiceChip(
                              label: Text('All (${allQs.length})'),
                              selected: _selectedCategory == null,
                              onSelected: (_) =>
                                  setState(() => _selectedCategory = null),
                            ),
                            for (final entry in counts.entries)
                              ChoiceChip(
                                label: Text('${entry.key} (${entry.value})'),
                                selected: _selectedCategory == entry.key,
                                onSelected: (_) => setState(
                                  () => _selectedCategory = entry.key,
                                ),
                              ),
                          ],
                        );
                      },
                    ),
                  ],
                  const SizedBox(height: 20),
                  SectionHeading(AppLanguage.text(context, 'Leaderboard')),
                  const SizedBox(height: 10),
                  leaderboard.when(
                    loading: () => const Padding(
                      padding: EdgeInsets.symmetric(vertical: 32),
                      child: Center(child: CircularProgressIndicator()),
                    ),
                    error: (e, _) => ErrorView(
                      message: e.toString(),
                      onRetry: () => ref.invalidate(quizLeaderboardProvider),
                    ),
                    data: (rows) {
                      if (rows.isEmpty) {
                        return const DesignEmpty(
                          'No leaderboard entries yet',
                          'Play today’s Daily Quiz to take the #1 spot!',
                          icon: StitchIcons.emoji_events,
                        );
                      }
                      final top3 = rows.take(3).toList();
                      final rest = rows.length > 3
                          ? rows.sublist(3)
                          : const <Map<String, dynamic>>[];
                      return Column(
                        children: [
                          Container(
                            padding: const EdgeInsets.fromLTRB(12, 18, 12, 16),
                            decoration: BoxDecoration(
                              gradient: const LinearGradient(
                                colors: [Color(0xFFEBF7FF), Color(0xFFFFFFFF)],
                                begin: Alignment.topCenter,
                                end: Alignment.bottomCenter,
                              ),
                              borderRadius: BorderRadius.circular(20),
                              border: Border.all(
                                color: const Color(0xFFCCE7FF),
                              ),
                            ),
                            child: Row(
                              crossAxisAlignment: CrossAxisAlignment.end,
                              children: [
                                if (top3.length > 1)
                                  Expanded(
                                    child: _podiumTile(
                                      t,
                                      row: top3[1],
                                      rank: 2,
                                      badgeColor: const Color(0xFF94A3B8),
                                      elevated: false,
                                    ),
                                  ),
                                Expanded(
                                  child: _podiumTile(
                                    t,
                                    row: top3[0],
                                    rank: 1,
                                    badgeColor: AppColors.gold,
                                    elevated: true,
                                  ),
                                ),
                                if (top3.length > 2)
                                  Expanded(
                                    child: _podiumTile(
                                      t,
                                      row: top3[2],
                                      rank: 3,
                                      badgeColor: const Color(0xFFD97706),
                                      elevated: false,
                                    ),
                                  ),
                              ],
                            ),
                          ),
                          if (rest.isNotEmpty) ...[
                            const SizedBox(height: 12),
                            DesignCard(
                              border: true,
                              padding: EdgeInsets.zero,
                              child: Column(
                                children: [
                                  for (int i = 0; i < rest.length; i++) ...[
                                    if (i > 0)
                                      const Divider(
                                        height: 1,
                                        color: AppColors.outline,
                                      ),
                                    ListTile(
                                      leading: CircleAvatar(
                                        radius: 17,
                                        backgroundColor: const Color(
                                          0xFFE8F6FF,
                                        ),
                                        child: Text(
                                          '#${rest[i]['rank'] ?? (i + 4)}',
                                          style: t.labelSmall?.copyWith(
                                            color: AppColors.brown,
                                            fontWeight: FontWeight.w700,
                                          ),
                                        ),
                                      ),
                                      title: Text(
                                        (rest[i]['name'] as String?) ??
                                            'Aditya Member',
                                        style: t.titleSmall?.copyWith(
                                          fontWeight: FontWeight.w600,
                                        ),
                                      ),
                                      subtitle: Text(
                                        '${rest[i]['streakCount'] ?? 0}d streak',
                                        style: t.bodySmall,
                                      ),
                                      trailing: Container(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 10,
                                          vertical: 4,
                                        ),
                                        decoration: BoxDecoration(
                                          color: AppColors.amber.withValues(
                                            alpha: 0.14,
                                          ),
                                          borderRadius: BorderRadius.circular(
                                            99,
                                          ),
                                        ),
                                        child: Text(
                                          '${rest[i]['points'] ?? 0} Pts',
                                          style: t.labelSmall?.copyWith(
                                            color: AppColors.brown,
                                            fontWeight: FontWeight.w700,
                                          ),
                                        ),
                                      ),
                                    ),
                                  ],
                                ],
                              ),
                            ),
                          ],
                        ],
                      );
                    },
                  ),
                ],
              ),
            )
          : quiz.when(
              loading: () => const LoadingView(),
              error: (e, _) => ErrorView(
                message: e.toString(),
                onRetry: () => ref.invalidate(quizQuestionsProvider),
              ),
              data: (allQuestions) {
                final questions = _selectedCategory == null
                    ? allQuestions
                    : allQuestions
                          .where(
                            (item) =>
                                (item.categoryName ?? '').trim() ==
                                _selectedCategory,
                          )
                          .toList();
                if (questions.isEmpty) {
                  return DesignEmpty(
                    'No quiz published today',
                    'Come back soon for the next Daily Quiz.',
                    icon: StitchIcons.quiz,
                    action: DesignButton(
                      AppLanguage.text(context, 'Leaderboard'),
                      onPressed: () => setState(() => _started = false),
                    ),
                  );
                }
                final index = _index.clamp(0, questions.length - 1);
                final q = questions[index];
                final last = index == questions.length - 1;
                if (_done) {
                  return Center(
                    child: DesignEmpty(
                      'Quiz Completed',
                      '$_correct of ${questions.length} correct. You earned +$_earned points today.',
                      icon: StitchIcons.emoji_events,
                      action: Wrap(
                        spacing: 10,
                        runSpacing: 8,
                        alignment: WrapAlignment.center,
                        children: [
                          FilledButton(
                            onPressed: () => context.push('/rewards'),
                            child: const Text('View rewards'),
                          ),
                          OutlinedButton(
                            onPressed: () => setState(() {
                              _done = false;
                              _started = false;
                            }),
                            child: Text(
                              AppLanguage.text(context, 'Leaderboard'),
                            ),
                          ),
                        ],
                      ),
                    ),
                  );
                }
                return LayoutBuilder(
                  builder: (c, constraints) => SingleChildScrollView(
                    padding: const EdgeInsets.fromLTRB(16, 16, 16, 112),
                    child: ConstrainedBox(
                      constraints: BoxConstraints(
                        minHeight: (constraints.maxHeight - 128).clamp(
                          0,
                          double.infinity,
                        ),
                      ),
                      child: IntrinsicHeight(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            Row(
                              children: [
                                Text(
                                  'Question ${index + 1} of ${questions.length}',
                                  style: t.labelSmall?.copyWith(
                                    color: AppColors.muted,
                                  ),
                                ),
                                const Spacer(),
                                Text(
                                  '+${q.points} Pts / answer',
                                  style: t.labelSmall?.copyWith(
                                    color: AppColors.crimson,
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 8),
                            LinearProgressIndicator(
                              value: (index + 1) / questions.length,
                              minHeight: 6,
                              color: AppColors.amber,
                              backgroundColor: AppColors.n100,
                              borderRadius: const BorderRadius.all(
                                Radius.circular(99),
                              ),
                            ),
                            const SizedBox(height: 24),
                            Container(
                              padding: const EdgeInsets.all(22),
                              decoration: BoxDecoration(
                                borderRadius: BorderRadius.circular(22),
                                gradient: const LinearGradient(
                                  begin: Alignment.topLeft,
                                  end: Alignment.bottomRight,
                                  colors: [
                                    Color(0xFF001F54),
                                    Color(0xFF00449E),
                                  ],
                                ),
                                boxShadow: [
                                  BoxShadow(
                                    color: const Color(
                                      0xFF00449E,
                                    ).withValues(alpha: 0.22),
                                    blurRadius: 18,
                                    offset: const Offset(0, 8),
                                  ),
                                ],
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  if ((q.categoryName ?? '').trim().isNotEmpty) ...[
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 10,
                                        vertical: 4,
                                      ),
                                      decoration: BoxDecoration(
                                        color: Colors.white.withValues(
                                          alpha: 0.16,
                                        ),
                                        borderRadius: BorderRadius.circular(99),
                                      ),
                                      child: Text(
                                        q.categoryName!.trim(),
                                        style: t.labelSmall?.copyWith(
                                          color: Colors.white,
                                          fontWeight: FontWeight.w700,
                                        ),
                                      ),
                                    ),
                                    const SizedBox(height: 12),
                                  ],
                                  Text(
                                    q.question,
                                    style: t.headlineSmall?.copyWith(
                                      color: Colors.white,
                                      fontWeight: FontWeight.w700,
                                      height: 1.35,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(height: 16),
                            for (int i = 0; i < q.options.length; i++) ...[
                              Builder(
                                builder: (context) {
                                  final isCorrectOpt =
                                      _result?.correctIndex == i;
                                  final isPicked = _selected == i;
                                  final isWrongPicked =
                                      _result != null &&
                                      isPicked &&
                                      !isCorrectOpt;
                                  final letter = String.fromCharCode(65 + i);
                                  final isDark =
                                      Theme.of(context).brightness ==
                                      Brightness.dark;
                                  return InkWell(
                                    borderRadius: BorderRadius.circular(18),
                                    onTap: _result != null || _busy
                                        ? null
                                        : () {
                                            setState(() => _selected = i);
                                            _submit(q);
                                          },
                                    child: LiquidGlass(
                                      dark: isDark,
                                      blur: false,
                                      tintOpacity: isCorrectOpt
                                          ? 0.22
                                          : isWrongPicked
                                          ? 0.18
                                          : isPicked
                                          ? 0.20
                                          : 0.65,
                                      borderRadius: BorderRadius.circular(18),
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 14,
                                        vertical: 13,
                                      ),
                                      child: Row(
                                        children: [
                                          Container(
                                            width: 30,
                                            height: 30,
                                            alignment: Alignment.center,
                                            decoration: BoxDecoration(
                                              shape: BoxShape.circle,
                                              color: isCorrectOpt
                                                  ? AppColors.success
                                                  : isWrongPicked
                                                  ? AppColors.crimson
                                                  : isPicked
                                                  ? AppColors.amber
                                                  : AppColors.brown.withValues(
                                                      alpha: 0.10,
                                                    ),
                                            ),
                                            child: Text(
                                              letter,
                                              style: t.labelMedium?.copyWith(
                                                fontWeight: FontWeight.w800,
                                                color:
                                                    isCorrectOpt ||
                                                        isWrongPicked ||
                                                        isPicked
                                                    ? Colors.white
                                                    : AppColors.brown,
                                              ),
                                            ),
                                          ),
                                          const SizedBox(width: 12),
                                          Expanded(
                                            child: Text(
                                              q.options[i],
                                              style: t.titleSmall?.copyWith(
                                                fontWeight: FontWeight.w600,
                                              ),
                                            ),
                                          ),
                                          const SizedBox(width: 8),
                                          Icon(
                                            isCorrectOpt
                                                ? StitchIcons.check_circle
                                                : isWrongPicked
                                                ? Icons.cancel_rounded
                                                : isPicked
                                                ? StitchIcons
                                                      .radio_button_checked
                                                : StitchIcons
                                                      .radio_button_unchecked,
                                            size: 20,
                                            color: isCorrectOpt
                                                ? AppColors.success
                                                : isWrongPicked
                                                ? AppColors.crimson
                                                : isPicked
                                                ? AppColors.amber
                                                : AppColors.muted,
                                          ),
                                        ],
                                      ),
                                    ),
                                  );
                                },
                              ),
                              if (i < q.options.length - 1)
                                const SizedBox(height: 10),
                            ],
                            if (_result != null) ...[
                              const SizedBox(height: 16),
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 14,
                                  vertical: 10,
                                ),
                                decoration: BoxDecoration(
                                  color:
                                      (_result!.isCorrect
                                              ? AppColors.success
                                              : AppColors.amber)
                                          .withValues(alpha: 0.14),
                                  borderRadius: BorderRadius.circular(14),
                                ),
                                child: Text(
                                  _result!.isCorrect
                                      ? 'Correct! +${_result!.earned} points collected'
                                      : 'Thanks for playing. The correct answer is highlighted.',
                                  style: t.bodyMedium?.copyWith(
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                            ],
                            const Spacer(),
                            const SizedBox(height: 24),
                            InkWell(
                              borderRadius: BorderRadius.circular(999),
                              onTap: _busy || _result == null
                                  ? null
                                  : () => setState(() {
                                      _earned += _result!.earned;
                                      if (_result!.isCorrect) _correct++;
                                      if (last) {
                                        _done = true;
                                      } else {
                                        _index = index + 1;
                                        _selected = null;
                                        _result = null;
                                      }
                                    }),
                              child: Opacity(
                                opacity: _busy || _result == null ? 0.5 : 1.0,
                                child: Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 20,
                                    vertical: 14,
                                  ),
                                  decoration: BoxDecoration(
                                    borderRadius: BorderRadius.circular(999),
                                    gradient: const LinearGradient(
                                      colors: [
                                        Color(0xFF002970),
                                        Color(0xFF00BAF2),
                                      ],
                                    ),
                                    boxShadow: [
                                      BoxShadow(
                                        color: const Color(
                                          0xFF00BAF2,
                                        ).withValues(alpha: 0.30),
                                        blurRadius: 14,
                                        offset: const Offset(0, 6),
                                      ),
                                    ],
                                  ),
                                  child: Row(
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    children: [
                                      Text(
                                        _busy
                                            ? 'Submitting…'
                                            : last && _result != null
                                            ? 'Finish Quiz'
                                            : 'Next Question',
                                        style: t.titleSmall?.copyWith(
                                          color: Colors.white,
                                          fontWeight: FontWeight.w800,
                                        ),
                                      ),
                                      const SizedBox(width: 8),
                                      const Icon(
                                        StitchIcons.arrow_forward,
                                        color: Colors.white,
                                        size: 18,
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(height: 8),
                            TextButton(
                              onPressed: () => setState(() => _started = false),
                              child: Text(
                                AppLanguage.text(context, 'Leaderboard'),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                );
              },
            ),
      ),
    );
  }

  Widget _heroChip(IconData icon, String label, Color color) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
    decoration: BoxDecoration(
      color: Colors.white.withValues(alpha: 0.14),
      borderRadius: BorderRadius.circular(99),
    ),
    child: Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 14, color: color),
        const SizedBox(width: 5),
        Text(
          label,
          style: const TextStyle(
            color: Colors.white,
            fontSize: 11,
            fontWeight: FontWeight.w700,
          ),
        ),
      ],
    ),
  );

  Widget _podiumTile(
    TextTheme t, {
    required Map<String, dynamic> row,
    required int rank,
    required Color badgeColor,
    required bool elevated,
  }) {
    final name = (row['name'] as String?)?.trim();
    final displayName = (name != null && name.isNotEmpty)
        ? name
        : 'Aditya Member';
    final initial = displayName.characters.first.toUpperCase();
    final pts = row['points'] ?? 0;
    final streak = row['streakCount'] ?? 0;

    return Padding(
      padding: EdgeInsets.only(bottom: elevated ? 10 : 0, left: 4, right: 4),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (elevated)
            const Icon(
              StitchIcons.emoji_events,
              size: 20,
              color: AppColors.gold,
            ),
          const SizedBox(height: 4),
          Stack(
            alignment: Alignment.bottomCenter,
            clipBehavior: Clip.none,
            children: [
              CircleAvatar(
                radius: elevated ? 28 : 22,
                backgroundColor: badgeColor.withValues(alpha: 0.22),
                child: CircleAvatar(
                  radius: elevated ? 24 : 19,
                  backgroundColor: AppColors.brown,
                  child: Text(
                    initial,
                    style: (elevated ? t.titleMedium : t.titleSmall)?.copyWith(
                      color: Colors.white,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ),
              Positioned(
                bottom: -6,
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 6,
                    vertical: 1,
                  ),
                  decoration: BoxDecoration(
                    color: badgeColor,
                    borderRadius: BorderRadius.circular(99),
                  ),
                  child: Text(
                    '#$rank',
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 10,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Text(
            displayName,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            textAlign: TextAlign.center,
            style: t.labelMedium?.copyWith(fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 2),
          Text(
            '$pts Pts · ${streak}d',
            style: t.labelSmall?.copyWith(
              color: AppColors.muted,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}
