import '../../core/config/env.dart';

/// A troupe (Jatra performing group) that publishes shorts.
class TroupeModel {
  TroupeModel({
    required this.id,
    required this.name,
    this.district,
    this.avatarUrl,
    this.isVerified = false,
    this.isFollowing = false,
  });

  final String id;
  final String name;
  final String? district;
  final String? avatarUrl;
  final bool isVerified;
  final bool isFollowing;

  factory TroupeModel.fromJson(Map<String, dynamic> json) {
    return TroupeModel(
      id: json['id'] as String,
      name: json['name'] as String? ?? '',
      district: json['district'] as String?,
      avatarUrl: Env.mediaUrl(json['avatarUrl'] as String?),
      isVerified: json['isVerified'] as bool? ?? false,
      isFollowing: json['isFollowing'] as bool? ?? false,
    );
  }

  TroupeModel copyWith({bool? isFollowing}) => TroupeModel(
    id: id,
    name: name,
    district: district,
    avatarUrl: avatarUrl,
    isVerified: isVerified,
    isFollowing: isFollowing ?? this.isFollowing,
  );
}

/// A Jatra Shorts reel. [hlsUrl] can be an adaptive-bitrate HLS manifest or a direct video URL — never a raw mp4.
class ShortModel {
  ShortModel({
    required this.id,
    this.caption,
    this.publishedAt,
    this.hlsUrl,
    this.posterUrl,
    this.durationSec,
    this.troupe,
    this.likeCount = 0,
    this.viewCount = 0,
    this.commentCount,
    this.isLiked = false,
    this.isSaved = false,
  });

  final String id;
  final String? caption;
  final DateTime? publishedAt;
  final String? hlsUrl;
  final String? posterUrl;
  final int? durationSec;
  final TroupeModel? troupe;
  final int likeCount;
  final int viewCount;

  /// Null until lazily fetched (the feed endpoint does not return a comment count).
  final int? commentCount;
  final bool isLiked;
  final bool isSaved;

  factory ShortModel.fromJson(Map<String, dynamic> json) {
    final video = json['videoMedia'] as Map<String, dynamic>?;
    final troupe = json['troupe'] as Map<String, dynamic>?;
    return ShortModel(
      id: json['id'] as String,
      caption: json['caption'] as String?,
      publishedAt: DateTime.tryParse(json['publishedAt']?.toString() ?? ''),
      hlsUrl: Env.mediaUrl((video?['hlsUrl'] ?? video?['cdnUrl']) as String?),
      posterUrl: Env.mediaUrl(video?['posterUrl'] as String?),
      durationSec: (video?['durationSec'] as num?)?.toInt(),
      troupe: troupe != null ? TroupeModel.fromJson(troupe) : null,
      likeCount: (json['likeCount'] as int?) ?? 0,
      viewCount: (json['viewCount'] as int?) ?? 0,
      isLiked: json['isLiked'] as bool? ?? false,
      isSaved: json['isSaved'] as bool? ?? false,
    );
  }

  ShortModel copyWith({
    bool? isLiked,
    int? likeCount,
    bool? isSaved,
    int? commentCount,
    TroupeModel? troupe,
  }) => ShortModel(
    id: id,
    caption: caption,
    publishedAt: publishedAt,
    hlsUrl: hlsUrl,
    posterUrl: posterUrl,
    durationSec: durationSec,
    troupe: troupe ?? this.troupe,
    likeCount: likeCount ?? this.likeCount,
    viewCount: viewCount,
    commentCount: commentCount ?? this.commentCount,
    isLiked: isLiked ?? this.isLiked,
    isSaved: isSaved ?? this.isSaved,
  );
}
