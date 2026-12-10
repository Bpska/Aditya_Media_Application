import '../../core/config/env.dart';

class ArticleModel {
  ArticleModel({
    required this.id,
    required this.title,
    required this.slug,
    this.kind = 'blog',
    this.summary,
    this.body,
    this.audioUrl,
    this.coverUrl,
    this.categoryLabel,
    this.authorName,
    this.isBreaking = false,
    this.viewCount = 0,
    this.likeCount = 0,
    this.publishedAt,
  });

  final String id;
  final String title;
  final String slug;
  final String kind;
  final String? summary;
  final String? body;
  final String? audioUrl;
  final String? coverUrl;
  final String? categoryLabel;
  final String? authorName;
  final bool isBreaking;
  final int viewCount;
  final int likeCount;
  final DateTime? publishedAt;

  factory ArticleModel.fromJson(Map<String, dynamic> json) {
    final cover = json['coverMedia'] as Map<String, dynamic>?;
    final cat = json['category'] as Map<String, dynamic>?;
    final author = json['author'] as Map<String, dynamic>?;
    return ArticleModel(
      id: json['id'] as String,
      title: json['title'] as String? ?? '',
      slug: json['slug'] as String? ?? '',
      kind: json['kind'] as String? ?? 'blog',
      summary: json['summary'] as String?,
      body: json['body'] as String?,
      audioUrl: Env.mediaUrl(
        (json['audioMedia'] as Map<String, dynamic>?)?['cdnUrl'] as String?,
      ),
      coverUrl: Env.mediaUrl(cover?['cdnUrl'] as String?),
      categoryLabel: cat?['nameEn'] as String?,
      authorName: author?['name'] as String?,
      isBreaking: json['isBreaking'] as bool? ?? false,
      viewCount: (json['viewCount'] as int?) ?? 0,
      likeCount: (json['likeCount'] as int?) ?? 0,
      publishedAt: json['publishedAt'] != null
          ? DateTime.tryParse(json['publishedAt'] as String)
          : null,
    );
  }
}
