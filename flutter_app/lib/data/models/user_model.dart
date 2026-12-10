class UserModel {
  UserModel({
    required this.id,
    required this.phone,
    this.name,
    this.email,
    this.avatarUrl,
    this.languagePref = 'od',
    this.role = 'user',
    this.points = 0,
    this.streakCount = 0,
    this.myRasi,
    this.district,
    this.myVillageName,
    this.followedTroupesCount = 0,
    this.todayScreenTimeMinutes = 0,
    this.dailyLimitMinutes = 60,
    this.nightModeEnabled = false,
    this.darkThemeEnabled = false,
    this.notificationsEnabled = true,
  });

  final String id;
  final String phone;
  final String? name;
  final String? email;
  final String? avatarUrl;
  final String languagePref;
  final String role;
  final int points;
  final int streakCount;
  final String? myRasi;
  final String? district;
  final String? myVillageName;
  final int followedTroupesCount;
  // Digital-wellbeing + app-settings fields (Profile & Settings, spec section 19).
  final int todayScreenTimeMinutes;
  final int dailyLimitMinutes;
  final bool nightModeEnabled;
  final bool darkThemeEnabled;
  final bool notificationsEnabled;

  factory UserModel.fromJson(Map<String, dynamic> json) => UserModel(
    id: json['id'] as String,
    phone: json['phone'] as String? ?? '',
    name: json['name'] as String?,
    email: json['email'] as String?,
    avatarUrl: json['avatarUrl'] as String?,
    languagePref: json['languagePref'] as String? ?? 'od',
    role: json['role'] as String? ?? 'user',
    points: (json['points'] as int?) ?? 0,
    streakCount: (json['streakCount'] as int?) ?? 0,
    myRasi: json['myRasi'] as String?,
    district: json['district'] as String?,
    myVillageName: json['myVillageName'] as String?,
    followedTroupesCount: (json['followedTroupesCount'] as int?) ?? 0,
    todayScreenTimeMinutes: (json['todayScreenTimeMinutes'] as int?) ?? 0,
    dailyLimitMinutes: (json['dailyLimitMinutes'] as int?) ?? 60,
    nightModeEnabled: json['nightModeEnabled'] as bool? ?? false,
    darkThemeEnabled: json['darkThemeEnabled'] as bool? ?? false,
    notificationsEnabled: json['notificationsEnabled'] as bool? ?? true,
  );

  UserModel copyWith({
    bool? darkThemeEnabled,
    bool? nightModeEnabled,
    bool? notificationsEnabled,
    String? languagePref,
  }) => UserModel(
    id: id,
    phone: phone,
    name: name,
    avatarUrl: avatarUrl,
    languagePref: languagePref ?? this.languagePref,
    role: role,
    points: points,
    streakCount: streakCount,
    myRasi: myRasi,
    district: district,
    myVillageName: myVillageName,
    followedTroupesCount: followedTroupesCount,
    todayScreenTimeMinutes: todayScreenTimeMinutes,
    dailyLimitMinutes: dailyLimitMinutes,
    nightModeEnabled: nightModeEnabled ?? this.nightModeEnabled,
    darkThemeEnabled: darkThemeEnabled ?? this.darkThemeEnabled,
    notificationsEnabled: notificationsEnabled ?? this.notificationsEnabled,
  );
}
