class CategoryModel {
  CategoryModel({
    required this.id,
    required this.slug,
    required this.nameEn,
    required this.nameOd,
    required this.nameHi,
  });
  final String id;
  final String slug;
  final String nameEn;
  final String nameOd;
  final String nameHi;

  factory CategoryModel.fromJson(Map<String, dynamic> json) => CategoryModel(
    id: json['id'] as String,
    slug: json['slug'] as String? ?? '',
    nameEn: json['nameEn'] as String? ?? '',
    nameOd: json['nameOd'] as String? ?? '',
    nameHi: json['nameHi'] as String? ?? '',
  );

  String label(String lang) => switch (lang) {
    'od' => nameOd,
    'hi' => nameHi,
    _ => nameEn,
  };
}
