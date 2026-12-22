# Flutter wrapper
-keep class io.flutter.app.** { *; }
-keep class io.flutter.plugin.** { *; }
-keep class io.flutter.util.** { *; }
-keep class io.flutter.view.** { *; }
-keep class io.flutter.** { *; }
-keep class io.flutter.plugins.** { *; }

# Keep ExoPlayer / Media3 classes used by video_player
-keep class androidx.media3.** { *; }
-dontwarn androidx.media3.**

# Keep FlutterSecureStorage / Tink / Keystore crypto classes
-keep class com.google.crypto.tink.** { *; }
-dontwarn com.google.crypto.tink.**
-keep class com.it_nomads.fluttersecurestorage.** { *; }

# Keep Google Play Core / JNI reflection targets
-dontwarn com.google.android.play.core.**
