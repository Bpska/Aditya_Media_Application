class UserModel {
  UserModel({
    required this.id,
    required this.phone,
    this.name,
    this.gender,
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
    this.isSubscribed = false,
    this.hasPassword = false,
  });

  final String id;
  final String phone;
  final String? name;
  final String? gender;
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
  final bool isSubscribed;
  final bool hasPassword;

  factory UserModel.fromJson(Map<String, dynamic> json) => UserModel(
    id: json['id'] as String,
    phone: json['phone'] as String? ?? '',
    name: json['name'] as String?,
    gender: json['gender'] as String?,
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
    isSubscribed: json['isSubscribed'] as bool? ?? false,
    hasPassword: json['hasPassword'] as bool? ?? false,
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
    gender: gender,
    email: email,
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
    isSubscribed: isSubscribed,
    hasPassword: hasPassword,
  );
}
