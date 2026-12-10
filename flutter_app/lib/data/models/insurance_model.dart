// Insurance catalogue and DTOs used by the existing insurance API.

/// One insurance plan tier shown on the Jatra Kalyan Bima screen.
class InsurancePlan {
  const InsurancePlan({
    required this.id,
    required this.nameOdia,
    required this.nameEnglish,
    required this.yearlyPremium,
    required this.coverAmount,
    required this.coverNoteOdia,
    this.isPopular = false,
    this.description,
  });

  final String id; // 'silver' | 'gold' | 'platinum'
  final String nameOdia;
  final String nameEnglish;
  final int yearlyPremium;
  final int coverAmount;
  final String coverNoteOdia;
  final bool isPopular;
  final String? description;

  factory InsurancePlan.fromJson(Map<String, dynamic> json) => InsurancePlan(
    id: json['id'] as String,
    nameOdia: json['nameOdia'] as String,
    nameEnglish: json['nameEnglish'] as String,
    yearlyPremium: json['yearlyPremium'] as int,
    coverAmount: json['coverAmount'] as int,
    coverNoteOdia: json['description'] as String,
    description: json['description'] as String,
    isPopular: json['isPopular'] as bool,
  );
}

/// Role filter chips for "who is this plan for".
enum ArtistRole { actor, musician, costumeStaff, stageWorker }

extension ArtistRoleLabel on ArtistRole {
  String get labelOdia => switch (this) {
    ArtistRole.actor => 'ଅଭିନେତା',
    ArtistRole.musician => 'ବାଦ୍ୟକାର',
    ArtistRole.costumeStaff => 'ସାଜସଜ୍ଜା-ଲାଜର',
    ArtistRole.stageWorker => 'ମଞ୍ଚ କର୍ମୀ',
  };

  String get labelEnglish => switch (this) {
    ArtistRole.actor => 'Actor',
    ArtistRole.musician => 'Musician',
    ArtistRole.costumeStaff => 'Costume staff',
    ArtistRole.stageWorker => 'Stage worker',
  };
}

/// Server-backed digital policy card shown below the plan list once a plan is active.
class DigitalPolicyCard {
  const DigitalPolicyCard({
    required this.policyNumber,
    required this.planId,
    required this.validUntil,
    required this.isActive,
    required this.emergencyHelpline,
    this.isRejected = false,
  });

  final String policyNumber;
  final String planId;
  final String validUntil; // display string, e.g. "31 ମାର୍ଚ୍ଚ 2027"
  final bool isActive;
  final bool isRejected;
  final String emergencyHelpline;
}

/// Local constant plan catalogue — matches DESIGN_SPEC_18_SCREENS.md section 17 exactly.
const kInsurancePlans = <InsurancePlan>[
  InsurancePlan(
    id: 'silver',
    nameOdia: 'ସିଲଭର',
    nameEnglish: 'Silver',
    yearlyPremium: 365,
    coverAmount: 300000,
    coverNoteOdia: '₹3,00,000 କଭର',
  ),
  InsurancePlan(
    id: 'gold',
    nameOdia: 'ଗୋଲ୍ଡ',
    nameEnglish: 'Gold',
    yearlyPremium: 750,
    coverAmount: 600000,
    coverNoteOdia: '₹6,00,000 କଭର + ଦୁର୍ଘଟଣା ସହାୟତା',
    isPopular: true,
  ),
  InsurancePlan(
    id: 'platinum',
    nameOdia: 'ପ୍ଲାଟିନମ',
    nameEnglish: 'Platinum',
    yearlyPremium: 1200,
    coverAmount: 1000000,
    coverNoteOdia: '₹10,00,000 ସମ୍ପୂର୍ଣ୍ଣ ପରିବାର କଭର',
  ),
];

/// KYC form data captured in the bottom-sheet modal (screen 18). Submitted to the insurance API.
class KycFormData {
  const KycFormData({
    this.fullName = '',
    this.aadhaarNumber = '',
    this.team,
    this.role,
    this.nomineeName = '',
    this.nomineeRelation = '',
    this.dpdpConsent = false,
  });

  final String fullName;
  final String aadhaarNumber;
  final String? team;
  final ArtistRole? role;
  final String nomineeName;
  final String nomineeRelation;
  final bool dpdpConsent;

  bool get isValid =>
      fullName.trim().isNotEmpty &&
      aadhaarNumber.trim().length >= 4 &&
      team != null &&
      role != null &&
      nomineeName.trim().isNotEmpty &&
      nomineeRelation.trim().isNotEmpty &&
      dpdpConsent;

  KycFormData copyWith({
    String? fullName,
    String? aadhaarNumber,
    String? team,
    ArtistRole? role,
    String? nomineeName,
    String? nomineeRelation,
    bool? dpdpConsent,
  }) {
    return KycFormData(
      fullName: fullName ?? this.fullName,
      aadhaarNumber: aadhaarNumber ?? this.aadhaarNumber,
      team: team ?? this.team,
      role: role ?? this.role,
      nomineeName: nomineeName ?? this.nomineeName,
      nomineeRelation: nomineeRelation ?? this.nomineeRelation,
      dpdpConsent: dpdpConsent ?? this.dpdpConsent,
    );
  }
}

/// Mock team list (no backend endpoint exists yet for troupes/teams in this context).
const kMockTeams = <String>[
  'ଜଗନ୍ନାଥ ଜାତ୍ରା ଦଳ',
  'ମା ତାରିଣୀ ନାଟ୍ୟ ସଂଘ',
  'ଉତ୍କଳ ଜାତ୍ରା ପାର୍ଟି',
  'ଅନ୍ୟାନ୍ୟ / ସ୍ୱତନ୍ତ୍ର',
];
