class StreakModel {
  StreakModel({
    required this.streak,
    required this.checkedInToday,
    required this.points,
    required this.rewardPerCheckIn,
    this.streakEnabled = true,
    this.todayWeekday = 1,
    this.checkedInWeekdays = const {},
  });
  final int streak;
  final bool checkedInToday;
  final int points;
  final int rewardPerCheckIn;
  final bool streakEnabled;
  /// 1 = Monday .. 7 = Sunday (IST).
  final int todayWeekday;
  /// Exact weekdays (1..7) checked in during the current Mon-Sun week.
  final Set<int> checkedInWeekdays;

  factory StreakModel.fromJson(Map<String, dynamic> j) {
    final today = (j['todayWeekday'] as int?) ?? DateTime.now().weekday;
    final rawDays = j['checkedInWeekdays'];
    final days = rawDays is List
        ? rawDays.whereType<num>().map((e) => e.toInt()).toSet()
        : (j['checkedInToday'] == true ? {today} : <int>{});
    return StreakModel(
      streak: (j['streak'] as int?) ?? 0,
      checkedInToday: j['checkedInToday'] as bool? ?? false,
      points: (j['points'] as int?) ?? 0,
      rewardPerCheckIn: (j['rewardPerCheckIn'] as int?) ?? 9,
      streakEnabled: j['streakEnabled'] as bool? ?? true,
      todayWeekday: today,
      checkedInWeekdays: days,
    );
  }
}

class ReferralModel {
  ReferralModel({
    required this.code,
    required this.shareLink,
    required this.shareText,
    required this.totalReferrals,
    required this.pointsEarned,
    required this.rewardPerReferral,
    required this.canApplyCode,
  });
  final String code;
  final String shareLink;
  final String shareText;
  final int totalReferrals;
  final int pointsEarned;
  final int rewardPerReferral;
  final bool canApplyCode;

  factory ReferralModel.fromJson(Map<String, dynamic> j) => ReferralModel(
    code: j['code'] as String? ?? '',
    shareLink: j['shareLink'] as String? ?? '',
    shareText: j['shareText'] as String? ?? '',
    totalReferrals: (j['totalReferrals'] as int?) ?? 0,
    pointsEarned: (j['pointsEarned'] as int?) ?? 0,
    rewardPerReferral: (j['rewardPerReferral'] as int?) ?? 50,
    canApplyCode: j['canApplyCode'] as bool? ?? false,
  );
}
