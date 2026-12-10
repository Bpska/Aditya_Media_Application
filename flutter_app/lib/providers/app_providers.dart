import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../core/network/dio_client.dart';
import '../core/storage/token_storage.dart';
import '../data/repositories/auth_repository.dart';
import '../data/repositories/user_repository.dart';
import '../data/repositories/articles_repository.dart';
import '../data/repositories/astrology_repository.dart';
import '../data/repositories/rewards_repository.dart';
import '../data/repositories/villages_repository.dart';
import '../data/repositories/shorts_repository.dart';
import '../data/repositories/engagement_repository.dart';
import '../data/repositories/finance_repository.dart';
import '../data/repositories/greeting_repository.dart';
import 'auth_controller.dart';

final secureStorageProvider = Provider<FlutterSecureStorage>((ref) {
  return const FlutterSecureStorage(aOptions: AndroidOptions());
});

final tokenStorageProvider = Provider<TokenStorage>((ref) {
  return TokenStorage(ref.watch(secureStorageProvider));
});

final dioClientProvider = Provider<DioClient>((ref) {
  final tokens = ref.watch(tokenStorageProvider);
  return DioClient(
    tokens,
    onLogout: () async =>
        ref.read(authControllerProvider.notifier).onSessionExpired(),
  );
});

final authRepositoryProvider = Provider<AuthRepository>((ref) {
  return AuthRepository(
    ref.watch(dioClientProvider),
    ref.watch(tokenStorageProvider),
  );
});

final userRepositoryProvider = Provider<UserRepository>((ref) {
  return UserRepository(ref.watch(dioClientProvider));
});

final articlesRepositoryProvider = Provider<ArticlesRepository>((ref) {
  return ArticlesRepository(ref.watch(dioClientProvider));
});

final astrologyRepositoryProvider = Provider<AstrologyRepository>((ref) {
  return AstrologyRepository(ref.watch(dioClientProvider));
});

final financeRepositoryProvider = Provider<FinanceRepository>((ref) {
  return FinanceRepository(ref.watch(dioClientProvider));
});

final greetingRepositoryProvider = Provider<GreetingRepository>((ref) {
  return GreetingRepository(ref.watch(dioClientProvider));
});

class LanguageNotifier extends Notifier<String> {
  @override
  String build() {
    final accountLanguage = ref.watch(
      authControllerProvider.select((auth) => auth.user?.languagePref),
    );
    if (accountLanguage != null) return accountLanguage;
    Future.microtask(() async {
      try {
        final prefs = await SharedPreferences.getInstance();
        if (ref.mounted &&
            ref.read(authControllerProvider).user == null &&
            !_changed) {
          state = prefs.getString('app_language') ?? 'od';
        }
      } catch (_) {}
    });
    return 'od';
  }

  bool _changed = false;

  Future<void> setLanguage(String lang) async {
    if (!const ['od', 'en', 'hi'].contains(lang)) return;
    final user = ref.read(authControllerProvider).user;
    if (user != null) {
      await ref
          .read(authControllerProvider.notifier)
          .updatePreferences(language: lang);
    } else {
      _changed = true;
      final preferences = await SharedPreferences.getInstance();
      await preferences.setString('app_language', lang);
      if (ref.mounted) state = lang;
    }
  }
}

final rewardsRepositoryProvider = Provider<RewardsRepository>((ref) {
  return RewardsRepository(ref.watch(dioClientProvider));
});

final villagesRepositoryProvider = Provider<VillagesRepository>((ref) {
  return VillagesRepository(ref.watch(dioClientProvider));
});

final shortsRepositoryProvider = Provider<ShortsRepository>((ref) {
  return ShortsRepository(ref.watch(dioClientProvider));
});

final engagementRepositoryProvider = Provider<EngagementRepository>((ref) {
  return EngagementRepository(ref.watch(dioClientProvider));
});

/// Selected content language: 'od' | 'en' | 'hi'.
final languageProvider = NotifierProvider<LanguageNotifier, String>(
  LanguageNotifier.new,
);

class GuestThemeNotifier extends Notifier<bool> {
  bool _changed = false;

  @override
  bool build() {
    Future.microtask(() async {
      try {
        final prefs = await SharedPreferences.getInstance();
        if (ref.mounted && !_changed) {
          state = prefs.getBool('app_dark_mode') ?? false;
        }
      } catch (_) {}
    });
    return false;
  }

  Future<void> setDark(bool value) async {
    _changed = true;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool('app_dark_mode', value);
    if (ref.mounted) state = value;
  }
}

final guestThemeProvider = NotifierProvider<GuestThemeNotifier, bool>(
  GuestThemeNotifier.new,
);
