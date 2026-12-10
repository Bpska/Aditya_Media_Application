class Paginated<T> {
  Paginated({
    required this.items,
    required this.page,
    required this.totalPages,
  });
  final List<T> items;
  final int page;
  final int totalPages;

  factory Paginated.fromJson(
    Map<String, dynamic> json,
    T Function(Map<String, dynamic>) fromItem,
  ) {
    final meta = (json['meta'] as Map<String, dynamic>?) ?? const {};
    return Paginated(
      items: ((json['items'] as List?) ?? [])
          .map((e) => fromItem(e as Map<String, dynamic>))
          .toList(),
      page: (meta['page'] as int?) ?? 1,
      totalPages: (meta['totalPages'] as int?) ?? 1,
    );
  }

  bool get hasMore => page < totalPages;
}
