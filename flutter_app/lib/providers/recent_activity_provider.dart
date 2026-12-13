import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/network/dio_client.dart';
import 'app_providers.dart';
import 'auth_controller.dart';

final recentActivityProvider =
    FutureProvider.autoDispose<List<Map<String, dynamic>>>((ref) {
      final userId = ref.watch(
        authControllerProvider.select((s) => s.user?.id),
      );
      if (userId == null) return const [];
      return ref.watch(userRepositoryProvider).recentActivity();
    });

final articleInteractionsProvider = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>((ref, ids) async {
      final userId = ref.watch(
        authControllerProvider.select((s) => s.user?.id),
      );
      if (userId == null || ids.isEmpty) return const {};
      final dio = ref.watch(dioClientProvider).dio;
      final cancelToken = CancelToken();
      ref.onDispose(cancelToken.cancel);
      final response = await dio.get(
        '/users/me/article-interactions',
        queryParameters: {'ids': ids},
        cancelToken: cancelToken,
      );
      return DioClient.unwrap(response) as Map<String, dynamic>;
    });
