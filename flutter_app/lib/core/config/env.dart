/// Runtime configuration. Override at build time with:
///   `flutter run --dart-define=API_BASE_URL=http://<host>:5100/api/v1`
class Env {
  /// 10.0.2.2 is the Android emulator alias for the host machine's localhost.
  static const String apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    // defaultValue: 'http://201.18.209.116:5100/api/v1',
    defaultValue: 'http://127.0.0.1:5100/api/v1',
  );

  static const String websiteBaseUrl = String.fromEnvironment(
    'WEBSITE_BASE_URL',
    defaultValue: 'https://adityamedia.in',
  );

  /// Public legal pages (must be reachable without login for Google Play).
  static const String legalBaseUrl = String.fromEnvironment(
    'LEGAL_BASE_URL',
    defaultValue: 'https://api.adityamedia.in/api/v1/legal',
  );
  static const String appDownloadUrl = String.fromEnvironment(
    'APP_DOWNLOAD_URL',
    defaultValue: 'https://play.google.com/store/apps/details?id=com.logisaar.adityamedia.aditya_media',
  );

  static String get privacyPolicyUrl => '$websiteBaseUrl/privacy';
  static String get termsUrl => '$websiteBaseUrl/terms';
  static String get deleteAccountUrl => '$legalBaseUrl/delete-account';

  static String? mediaUrl(String? value) {
    if (value == null || value.isEmpty) return null;
    if (value.startsWith('/media/')) {
      return '${apiBaseUrl.replaceFirst(RegExp(r'/$'), '')}$value';
    }
    if (value.startsWith('/')) {
      final root = apiBaseUrl.replaceFirst(RegExp(r'/api/v\d+/?$'), '');
      return '$root$value';
    }
    return value;
  }

  static const String supportEmail = String.fromEnvironment(
    'SUPPORT_EMAIL',
    defaultValue: 'support@logisaar.in',
  );

  static const Duration connectTimeout = Duration(seconds: 15);
  static const Duration receiveTimeout = Duration(seconds: 20);
}
