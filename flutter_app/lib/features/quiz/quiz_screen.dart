import '../../core/config/app_language.dart';
import '../../core/theme/stitch_icons.dart';

import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/theme/app_colors.dart';
import '../../providers/app_providers.dart';
import '../../providers/auth_controller.dart';
import '../../providers/engagement_provider.dart';
import '../../providers/rewards_provider.dart';
import '../../data/models/engagement_model.dart';
import '../../widgets/design_widgets.dart';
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
  int? _selected;
  QuizAnswerResult? _result;
  int _index = 0;
  int _earned = 0;
  int _correct = 0;
  bool _busy = false, _done = false;

  Future<void> _submit(QuizModel quiz) async {
    if (_selected == null || _busy) return;
    if (ref.read(authControllerProvider).isGuest) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Sign in to answer the daily quiz.')),
      );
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
      ref.invalidate(streakProvider);
      ref.invalidate(quizLeaderboardProvider);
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

    return Scaffold(
      appBar: DesignHeader(
        AppLanguage.text(context, 'Dainika Quiz'),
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
                    padding: const EdgeInsets.all(18),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(20),
                      gradient: const LinearGradient(
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                        colors: [AppColors.brownDeep, AppColors.brown],
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: AppColors.brown.withValues(alpha: 0.20),
                          blurRadius: 18,
                          offset: const Offset(0, 6),
                        ),
                      ],
                    ),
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
                                color: AppColors.success.withValues(alpha: 0.22),
                                borderRadius: BorderRadius.circular(99),
                                border: Border.all(
                                  color: AppColors.success.withValues(alpha: 0.6),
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
                            const Icon(
                              StitchIcons.emoji_events,
                              color: AppColors.gold,
                              size: 26,
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        Text(
                          AppLanguage.text(context, 'Dainika Quiz'),
                          style: t.headlineSmall?.copyWith(
                            color: Colors.white,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'Answer today’s free questions, build your daily streak, and climb the Odisha leaderboard.',
                          style: t.bodySmall?.copyWith(
                            color: Colors.white.withValues(alpha: 0.85),
                          ),
                        ),
                        const SizedBox(height: 16),
                        DesignButton(
                          AppLanguage.text(context, 'Play / Claim Daily Quiz'),
                          icon: StitchIcons.arrow_forward,
                          height: 48,
                          onPressed: () => setState(() => _started = true),
                        ),
                      ],
                    ),
                  ),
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
                          'Play today’s Dainika Quiz to take the #1 spot!',
                          icon: StitchIcons.emoji_events,
                        );
                      }
                      return DesignCard(
                        border: true,
                        padding: EdgeInsets.zero,
                        child: Column(
                          children: [
                            for (int i = 0; i < rows.length; i++) ...[
                              if (i > 0)
                                const Divider(
                                  height: 1,
                                  color: AppColors.outline,
                                ),
                              ListTile(
                                leading: CircleAvatar(
                                  radius: 18,
                                  backgroundColor: i == 0
                                      ? AppColors.gold
                                      : i == 1
                                      ? const Color(0xFFE2E8F0)
                                      : i == 2
                                      ? const Color(0xFFFED7AA)
                                      : AppColors.n100,
                                  child: Text(
                                    '#${rows[i]['rank'] ?? (i + 1)}',
                                    style: t.labelSmall?.copyWith(
                                      color: AppColors.ink,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ),
                                title: Text(
                                  (rows[i]['name'] as String?) ??
                                      'Aditya Member',
                                  style: t.titleSmall?.copyWith(
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                                subtitle: Text(
                                  '${rows[i]['streakCount'] ?? 0}d streak',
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
                                    borderRadius: BorderRadius.circular(99),
                                  ),
                                  child: Text(
                                    '${rows[i]['points'] ?? 0} Pts',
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
              data: (questions) {
                if (questions.isEmpty) {
                  return DesignEmpty(
                    'No quiz published today',
                    'Come back soon for the next Dainika Quiz.',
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
                      action: DesignButton(
                        AppLanguage.text(context, 'Leaderboard'),
                        onPressed: () => setState(() {
                          _done = false;
                          _started = false;
                        }),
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
                            DesignCard(
                              color: AppColors.brown,
                              padding: const EdgeInsets.all(24),
                              child: Text(
                                q.question,
                                style: t.headlineSmall?.copyWith(
                                  color: Colors.white,
                                ),
                              ),
                            ),
                            const SizedBox(height: 16),
                            for (int i = 0; i < q.options.length; i++) ...[
                              DesignCard(
                                border: true,
                                color: _result?.correctIndex == i
                                    ? AppColors.success.withValues(alpha: .12)
                                    : _selected == i
                                    ? AppColors.amber.withValues(alpha: .14)
                                    : AppColors.card,
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 16,
                                  vertical: 12,
                                ),
                                onTap: _result != null || _busy
                                    ? null
                                    : () {
                                        setState(() => _selected = i);
                                        _submit(q);
                                      },
                                child: Row(
                                  children: [
                                    Expanded(
                                      child: Text(
                                        q.options[i],
                                        style: t.titleMedium,
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    Icon(
                                      _result?.correctIndex == i
                                          ? StitchIcons.check_circle
                                          : _selected == i
                                          ? StitchIcons.radio_button_checked
                                          : StitchIcons.radio_button_unchecked,
                                      size: 20,
                                      color: _selected == i
                                          ? AppColors.crimson
                                          : AppColors.muted,
                                    ),
                                  ],
                                ),
                              ),
                              if (i < q.options.length - 1)
                                const SizedBox(height: 8),
                            ],
                            if (_result != null) ...[
                              const SizedBox(height: 16),
                              Text(
                                _result!.isCorrect
                                    ? 'Correct! +${_result!.earned} points'
                                    : 'Thanks for playing. The correct answer is highlighted.',
                                style: t.bodyMedium,
                              ),
                            ],
                            const Spacer(),
                            const SizedBox(height: 24),
                            DesignButton(
                              _busy
                                  ? 'Submitting…'
                                  : last && _result != null
                                  ? 'Finish Quiz'
                                  : 'Next Question',
                              icon: StitchIcons.arrow_forward,
                              onPressed: _busy || _result == null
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
    );
  }
}
