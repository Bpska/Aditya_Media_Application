class RasiModel {
  RasiModel({
    required this.rasi,
    required this.prediction,
    this.luckyNumber,
    this.luckyColor,
    this.luckyStar,
    this.rating,
    this.source,
    this.sourceUrl,
    this.providerDate,
    this.language,
  });

  final String rasi;
  final String prediction;
  final String? luckyNumber;
  final String? luckyColor;
  final String? luckyStar;
  final double? rating;
  final String? source, sourceUrl, providerDate, language;

  factory RasiModel.fromJson(Map<String, dynamic> json) => RasiModel(
    source: json['source'] as String?,
    sourceUrl: json['sourceUrl'] as String?,
    providerDate: json['providerDate'] as String?,
    language: json['language'] as String?,
    rasi: json['rasi'] as String? ?? '',
    prediction: json['prediction'] as String? ?? '',
    luckyNumber: json['luckyNumber'] as String?,
    luckyColor: json['luckyColor'] as String?,
    luckyStar: json['luckyStar'] as String?,
    rating: (json['rating'] as num?)?.toDouble(),
  );
}
