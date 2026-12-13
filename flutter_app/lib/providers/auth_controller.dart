import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../data/models/user_model.dart';
import '../core/network/api_exception.dart';
import 'app_providers.dart';

/// `guest` = "Skip as Guest": in the app with limited, read-only access —
/// no profile, no personalised data, no write actions (poll votes, quiz
/// answers, village-correction submits, bookmarks, troupe follows, etc.).
enum AuthStatus { unknown, authenticated, unauthenticated, guest }

class AuthState {
  const AuthState({this.status = AuthStatus.unknown, this.user});
  final AuthStatus status;
  final UserModel? user;

  bool get isGuest => status == AuthStatus.guest;

  AuthState copyWith({AuthStatus? status, UserModel? user}) =>
      AuthState(status: status ?? this.status, user: user ?? this.user);
}

final authControllerProvider = NotifierProvider<AuthController, AuthState>(
  AuthController.new,
);

class AuthController extends Notifier<AuthState> {
  @override
  AuthState build() => const AuthState();

  Future<void> bootstrap() async {
    final auth = ref.read(authRepositoryProvider);
    if (!await auth.hasSession()) {
      if (!ref.mounted) return;
      state = const AuthState(status: AuthStatus.unauthenticated);
      return;
    }
    try {
      await auth.linkCurrentAndroidDevice();
      if (!ref.mounted) return;
      final user = await ref.read(userRepositoryProvider).me();
      if (!ref.mounted) return;
      state = AuthState(status: AuthStatus.authenticated, user: user);
    } on ApiException catch (error) {
      if (error.statusCode == 409) {
        await auth.clearSession();
      }
      if (!ref.mounted) return;
      state = const AuthState(status: AuthStatus.unauthenticated);
    } catch (_) {
      await auth.clearSession();
      if (!ref.mounted) return;
      state = const AuthState(status: AuthStatus.unauthenticated);
    }
  }

  void setAuthenticated(UserModel user) {
    state = AuthState(status: AuthStatus.authenticated, user: user);
  }

  /// Updates a Profile & Settings preference on the server, then refreshes
  /// local state so toggles reflect immediately.
  Future<void> updatePreferences({
    String? name,
    String? email,
    String? gender,
    String? language,
    bool? nightModeEnabled,
    bool? darkThemeEnabled,
    bool? notificationsEnabled,
  }) async {
    final previousId = state.user?.id;
    final user = await ref
        .read(userRepositoryProvider)
        .updatePreferences(
          name: name,
          email: email,
          gender: gender,
          language: language,
          nightModeEnabled: nightModeEnabled,
          darkThemeEnabled: darkThemeEnabled,
          notificationsEnabled: notificationsEnabled,
        );
    if (!ref.mounted || state.user?.id != previousId) return;
    state = AuthState(status: state.status, user: user);
  }

  Future<void> refreshProfile() async {
    final previousId = state.user?.id;
    final user = await ref.read(userRepositoryProvider).me();
    if (!ref.mounted || state.user?.id != previousId) return;
    state = AuthState(status: state.status, user: user);
  }

  /// "Skip as Guest" — enters the app without a session, in limited
  /// read-only mode. No token is stored; any write action should prompt
  /// the guest to sign in instead (check `authControllerProvider` state's
  /// `isGuest` getter).
  void continueAsGuest() {
    state = const AuthState(status: AuthStatus.guest);
  }

  Future<void> logout() async {
    await ref.read(authRepositoryProvider).logout();
    if (!ref.mounted) return;
    state = const AuthState(status: AuthStatus.unauthenticated);
  }

  void onSessionExpired() {
    state = const AuthState(status: AuthStatus.unauthenticated);
  }
}
