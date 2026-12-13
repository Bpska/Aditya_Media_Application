import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../data/models/engagement_model.dart';
import 'app_providers.dart';

/// Today's active community polls.
final activePollsProvider = FutureProvider.autoDispose<List<PollModel>>((
  ref,
) async {
  return ref.watch(engagementRepositoryProvider).activePolls();
});

/// Published questions for today's quiz in display order.
final quizQuestionsProvider = FutureProvider.autoDispose<List<QuizModel>>((
  ref,
) async {
  return ref.watch(engagementRepositoryProvider).quizQuestions();
});

/// Top users & streaks for Dainika Quiz leaderboard.
final quizLeaderboardProvider =
    FutureProvider.autoDispose<List<Map<String, dynamic>>>((ref) async {
      return ref.watch(engagementRepositoryProvider).quizLeaderboard();
    });

/// Upcoming Jatra events for the calendar screen.
final upcomingEventsProvider =
    FutureProvider.autoDispose<List<JatraEventModel>>((ref) async {
      return ref.watch(engagementRepositoryProvider).upcomingEvents();
    });
