/// Odisha village directory entry.
///
/// NOTE: the current `Village` Prisma model (backend_nestjs/prisma/schema.prisma)
/// only stores a single `name` field (no separate Odia/English spellings), and has
/// no gram-panchayat, post-office, or phone-number columns. Until the backend adds
/// those columns, the fields below that describe them are left nullable and the UI
/// shows a "not available" placeholder instead of fabricating data.
class VillageModel {
  VillageModel({
    required this.id,
    required this.name,
    this.pin,
    this.policeStation,
    this.block,
    required this.district,
    this.state = 'Odisha',
    this.latitude,
    this.longitude,
  });

  final String id;
  final String name;
  final String? pin;
  final String? policeStation;
  final String? block;
  final String district;
  final String state;
  final double? latitude;
  final double? longitude;

  bool get hasCoordinates => latitude != null && longitude != null;

  factory VillageModel.fromJson(Map<String, dynamic> json) {
    return VillageModel(
      id: json['id'] as String,
      name: json['name'] as String? ?? '',
      pin: json['pin'] as String?,
      policeStation: json['policeStation'] as String?,
      block: json['block'] as String?,
      district: json['district'] as String? ?? '',
      state: json['state'] as String? ?? 'Odisha',
      latitude: (json['latitude'] as num?)?.toDouble(),
      longitude: (json['longitude'] as num?)?.toDouble(),
    );
  }
}

class VillageCorrectionField {
  static const pin = 'pin';
  static const policeStation = 'policeStation';
  static const block = 'block';
  static const name = 'name';
  static const district = 'district';

  static const all = [name, pin, policeStation, block, district];

  static String label(String field) => switch (field) {
    pin => 'PIN',
    policeStation => 'ଥାନା / Police Station',
    block => 'ପଞ୍ଚାୟତ / Block',
    name => 'ନାମ / Name',
    district => 'ଜିଲ୍ଲା / District',
    _ => field,
  };
}
