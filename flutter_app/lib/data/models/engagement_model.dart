// Models for the engagement module: polls, daily quiz and Jatra events.
// Mirrors backend_nestjs/src/modules/engagement (EngagementController/Service).

class PollOptionModel {
  PollOptionModel({
    required this.id,
    required this.label,
    required this.voteCount,
  });
  final String id;
  final String label;
  final int voteCount;

  factory PollOptionModel.fromJson(Map<String, dynamic> json) =>
      PollOptionModel(
        id: json['id'] as String? ?? '',
        label: json['label'] as String? ?? '',
        voteCount:
            (json['_count'] as Map<String, dynamic>?)?['votes'] as int? ?? 0,
      );
}

class PollModel {
  PollModel({
    required this.id,
    required this.question,
    required this.isActive,
    required this.closesAt,
    required this.options,
  });
  final String id;
  final String question;
  final bool isActive;
  final DateTime? closesAt;
  final List<PollOptionModel> options;

  int get totalVotes => options.fold(0, (sum, o) => sum + o.voteCount);

  factory PollModel.fromJson(Map<String, dynamic> json) => PollModel(
    id: json['id'] as String? ?? '',
    question: json['question'] as String? ?? '',
    isActive: json['isActive'] as bool? ?? false,
    closesAt: json['closesAt'] != null
        ? DateTime.tryParse(json['closesAt'] as String)
        : null,
    options: ((json['options'] as List?) ?? [])
        .map((e) => PollOptionModel.fromJson(e as Map<String, dynamic>))
        .toList(),
  );
}

class QuizModel {
  QuizModel({
    required this.id,
    required this.question,
    required this.options,
    required this.points,
    this.categoryId,
    this.categoryName,
  });
  final String id;
  final String question;
  final List<String> options;
  final int points;
  final String? categoryId;
  final String? categoryName;

  factory QuizModel.fromJson(Map<String, dynamic> json) {
    final cat = json['category'];
    return QuizModel(
      id: json['id'] as String? ?? '',
      question: json['question'] as String? ?? '',
      options: ((json['options'] as List?) ?? [])
          .map((e) => e as String)
          .toList(),
      points: (json['points'] as int?) ?? 10,
      categoryId:
          (json['categoryId'] as String?) ??
          (cat is Map<String, dynamic> ? cat['id'] as String? : null),
      categoryName: cat is Map<String, dynamic> ? cat['name'] as String? : null,
    );
  }
}

/// Result of answering a quiz: which option was correct and points earned.
class QuizAnswerResult {
  QuizAnswerResult({
    required this.isCorrect,
    required this.correctIndex,
    required this.earned,
    this.chosen,
  });
  final bool isCorrect;
  final int correctIndex;
  final int earned;
  final int? chosen;

  factory QuizAnswerResult.fromJson(Map<String, dynamic> json) =>
      QuizAnswerResult(
        isCorrect: json['isCorrect'] as bool? ?? false,
        correctIndex: (json['correctIndex'] as int?) ?? -1,
        earned: (json['earned'] as int?) ?? 0,
        chosen: json['chosen'] as int?,
      );
}

class JatraEventModel {
  JatraEventModel({
    required this.id,
    required this.title,
    required this.category,
    this.description,
    required this.district,
    required this.venue,
    required this.startsAt,
    required this.endsAt,
  });
  final String id;
  final String title;
  final String category;
  final String? description;
  final String? district;
  final String? venue;
  final DateTime startsAt;
  final DateTime? endsAt;

  factory JatraEventModel.fromJson(Map<String, dynamic> json) =>
      JatraEventModel(
        id: json['id'] as String? ?? '',
        title: json['title'] as String? ?? '',
        category: (json['category'] as String?)?.trim().isNotEmpty == true
            ? (json['category'] as String).trim()
            : 'Jatra Event',
        description: json['description'] as String?,
        district: json['district'] as String?,
        venue: json['venue'] as String?,
        startsAt:
            DateTime.tryParse(json['startsAt'] as String? ?? '') ??
            DateTime.now(),
        endsAt: json['endsAt'] != null
            ? DateTime.tryParse(json['endsAt'] as String)
            : null,
      );
}
