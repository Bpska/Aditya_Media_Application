class PanchangModel {
  PanchangModel({
    this.tithi,
    this.nakshatra,
    this.sunrise,
    this.sunset,
    this.festival,
    this.yoga,
    this.karana,
    this.location,
    this.sourceUrl,
  });
  final String? tithi;
  final String? nakshatra;
  final String? sunrise;
  final String? sunset;
  final String? festival;
  final String? yoga, karana, location, sourceUrl;

  factory PanchangModel.fromJson(Map<String, dynamic>? json) {
    if (json == null) return PanchangModel();
    return PanchangModel(
      yoga: json['yoga'] as String?,
      karana: json['karana'] as String?,
      location: json['location'] as String?,
      sourceUrl: json['sourceUrl'] as String?,
      tithi: json['tithi'] as String?,
      nakshatra: json['nakshatra'] as String?,
      sunrise: json['sunrise'] as String?,
      sunset: json['sunset'] as String?,
      festival: json['festival'] as String?,
    );
  }
}
