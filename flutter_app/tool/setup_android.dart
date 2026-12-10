
// Applies Google Play (API 36 / Android 16) requirements to the generated
// android/ folder. Run ONCE after `flutter create .` (safe to re-run):
//
//   dart run tool/setup_android.dart
//
// It sets compileSdk/targetSdk 36 and minSdk 24, enables predictive back,
// removes orientation locks (ignored on tablets/foldables in Android 16),
// keeps release builds HTTPS-only and allows plain HTTP only in debug builds.
import 'dart:io';

void main() {
  final app = Directory('android/app');
  if (!app.existsSync()) {
    stderr.writeln('android/ not found. Run `flutter create .` first.');
    exit(1);
  }
  _gradle();
  _mainManifest();
  _debugManifest();
  _checkAgp();
  stdout.writeln('\nDone. Now run: flutter clean && flutter pub get && flutter run');
}

void _gradle() {
  final kts = File('android/app/build.gradle.kts');
  final groovy = File('android/app/build.gradle');
  final f = kts.existsSync() ? kts : groovy;
  if (!f.existsSync()) {
    stderr.writeln('! app build.gradle not found, set compileSdk/targetSdk 36 manually');
    return;
  }
  final isKts = f == kts;
  var s = f.readAsStringSync();
  String set(String src, String key, String value) {
    final re = RegExp('^(\\s*)$key(Version)?\\s*=?\\s*[^\\n]+', multiLine: true);
    final line = isKts ? '$key = $value' : '$key $value';
    return re.hasMatch(src) ? src.replaceFirstMapped(re, (m) => '${m[1]}$line') : src;
  }
  s = set(s, 'compileSdk', '36');
  s = set(s, 'targetSdk', '36');
  s = set(s, 'minSdk', '24');
  f.writeAsStringSync(s);
  stdout.writeln('✓ ${f.path}: compileSdk 36, targetSdk 36, minSdk 24');
}

void _mainManifest() {
  final f = File('android/app/src/main/AndroidManifest.xml');
  var s = f.readAsStringSync();

  // Internet (release builds don't get it automatically).
  if (!s.contains('android.permission.INTERNET')) {
    s = s.replaceFirst('<application',
        '<uses-permission android:name="android.permission.INTERNET"/>\n    <application');
  }
  // Predictive back gesture (default on Android 16).
  if (!s.contains('enableOnBackInvokedCallback')) {
    s = s.replaceFirst('<application', '<application\n        android:enableOnBackInvokedCallback="true"');
  }
  // Allow every screen size / multi-window / foldable posture.
  if (!s.contains('resizeableActivity')) {
    s = s.replaceFirst('<application', '<application\n        android:resizeableActivity="true"');
  }
  // Orientation locks are ignored on large screens in Android 16 — remove them.
  s = s.replaceAll(RegExp(r'\s*android:screenOrientation="[^"]*"'), '');
  // App name shown on the launcher.
  s = s.replaceFirst(RegExp(r'android:label="[^"]*"'), 'android:label="Aditya Media"');
  f.writeAsStringSync(s);
  stdout.writeln('✓ main AndroidManifest: INTERNET, predictive back, resizable, no orientation lock');
}

void _debugManifest() {
  final f = File('android/app/src/debug/AndroidManifest.xml');
  if (!f.existsSync()) return;
  var s = f.readAsStringSync();
  if (s.contains('usesCleartextTraffic')) return;
  // Debug only: allow http:// to your local backend (10.0.2.2 / LAN IP).
  // Release stays HTTPS-only (Android default), as Play expects.
  s = s.replaceFirst('</manifest>',
      '    <application android:usesCleartextTraffic="true"/>\n</manifest>');
  f.writeAsStringSync(s);
  stdout.writeln('✓ debug AndroidManifest: cleartext HTTP allowed for local testing only');
}

void _checkAgp() {
  for (final p in ['android/settings.gradle.kts', 'android/settings.gradle']) {
    final f = File(p);
    if (!f.existsSync()) continue;
    final m = RegExp(r'com\.android\.application"?\)?\s*version\s*"?([\d.]+)')
        .firstMatch(f.readAsStringSync());
    if (m == null) return;
    final v = m[1]!.split('.').map(int.parse).toList();
    final ok = v[0] > 8 || (v[0] == 8 && (v[1] > 5 || (v[1] == 5 && (v.length > 2 ? v[2] : 0) >= 1)));
    stdout.writeln(ok
        ? '✓ Android Gradle Plugin ${m[1]} supports 16 KB page sizes'
        : '! Android Gradle Plugin ${m[1]} is too old for 16 KB pages — upgrade to 8.5.1+');
    return;
  }
}
