import '../../core/network/dio_client.dart';
import '../models/engagement_model.dart';

/// Polls, daily quiz and Jatra events — backed by backend_nestjs's
/// `engagement` module (EngagementController).
class EngagementRepository {
  EngagementRepository(this._client);
  final DioClient _client;

  Future<List<PollModel>> activePolls() async {
    try {
      final responses = await Future.wait([
        _client.dio.get('/engagement/polls/active'),
        _client.dio.get('/engagement/polls/results'),
      ]);
      final polls = <String, PollModel>{};
      for (final res in responses) {
        final list = (DioClient.unwrap(res) as List?) ?? [];
        for (final data in list) {
          final poll = PollModel.fromJson(data as Map<String, dynamic>);
          polls[poll.id] = poll;
        }
      }
      return polls.values.toList();
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  Future<void> vote(String pollId, String optionId) async {
    try {
      await _client.dio.post('/engagement/polls/$pollId/vote/$optionId');
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  Future<List<QuizModel>> quizQuestions() async {
    try {
      final res = await _client.dio.get('/engagement/quiz/today/questions');
      return (DioClient.unwrap(res) as List)
          .map((item) => QuizModel.fromJson(item as Map<String, dynamic>))
          .toList();
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  Future<List<Map<String, dynamic>>> quizLeaderboard() async {
    try {
      final res = await _client.dio.get('/engagement/quiz/leaderboard');
      return ((DioClient.unwrap(res) as List?) ?? [])
          .cast<Map<String, dynamic>>();
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  Future<QuizAnswerResult> answerQuiz(String quizId, int chosen) async {
    try {
      final res = await _client.dio.post(
        '/engagement/quiz/$quizId/answer',
        data: {'chosen': chosen},
      );
      return QuizAnswerResult.fromJson(
        DioClient.unwrap(res) as Map<String, dynamic>,
      );
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }

  Future<List<JatraEventModel>> upcomingEvents() async {
    try {
      final res = await _client.dio.get('/engagement/events/upcoming');
      final list = (DioClient.unwrap(res) as List?) ?? [];
      return list
          .map((e) => JatraEventModel.fromJson(e as Map<String, dynamic>))
          .toList();
    } catch (e) {
      throw DioClient.toApiException(e);
    }
  }
}
