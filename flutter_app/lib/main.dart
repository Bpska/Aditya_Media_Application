import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_displaymode/flutter_displaymode.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:media_kit/media_kit.dart';

import 'app.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await SystemChrome.setPreferredOrientations([DeviceOrientation.portraitUp]);

  // Jatra Shorts reel player (media_kit, not video_player — see docs spec).
  MediaKit.ensureInitialized();

  // Edge-to-edge is enforced on Android 15+ (targetSdk 35+): draw behind
  // transparent system bars; screens handle insets via Scaffold/SafeArea.
  SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      systemNavigationBarColor: Colors.transparent,
      systemNavigationBarContrastEnforced: false,
    ),
  );

  // Some Android OEMs start apps at 60 Hz. Ask for the highest refresh rate the
  // panel supports (90/120/144 Hz) at the current resolution. Never crash if
  // the device doesn't support display modes.
  if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
    try {
      await FlutterDisplayMode.setHighRefreshRate();
    } catch (_) {}
  }

  runApp(const ProviderScope(child: AdityaMediaApp()));
}
