import 'dart:async';
import 'package:video_player/video_player.dart';

/// Owns a small pool of [VideoPlayerController] instances keyed by video id so
/// only the current video + the next 2–3 are preloaded at once.
/// Uses Android Media3 / ExoPlayer via `video_player` for reliable audio & video.
class ReelControllerPool {
  ReelControllerPool({this.preloadWindow = 3});

  final int preloadWindow;
  final Map<String, VideoPlayerController> _controllers = {};
  final Map<String, Future<void>> _inits = {};

  VideoPlayerController controllerFor(
    String id,
    String url, {
    bool autoPlay = false,
    bool muted = false,
  }) {
    final existing = _controllers[id];
    if (existing != null) return existing;

    final controller = VideoPlayerController.networkUrl(
      Uri.parse(url),
      videoPlayerOptions: VideoPlayerOptions(mixWithOthers: false),
    );
    _controllers[id] = controller;
    _inits[id] = _initController(
      controller,
      autoPlay: autoPlay,
      muted: muted,
    );
    return controller;
  }

  Future<void> _initController(
    VideoPlayerController controller, {
    required bool autoPlay,
    required bool muted,
  }) async {
    try {
      await controller.initialize();
      await controller.setVolume(muted ? 0.0 : 1.0);
      if (autoPlay) {
        await controller.play();
      }
    } catch (_) {
      // Handled via controller.value.hasError in UI.
    }
  }

  Future<void> play(String id) async {
    final controller = _controllers[id];
    if (controller == null) return;
    await _inits[id];
    if (!controller.value.isPlaying) {
      await controller.play();
    }
  }

  Future<void> pause(String id) async {
    final controller = _controllers[id];
    if (controller == null) return;
    await _inits[id];
    if (controller.value.isPlaying) {
      await controller.pause();
    }
  }

  Future<void> setMuted(String id, bool muted) async {
    final controller = _controllers[id];
    if (controller == null) return;
    await _inits[id];
    await controller.setVolume(muted ? 0.0 : 1.0);
  }

  /// Pauses everything outside the active index and disposes controllers that
  /// fall outside the preload window.
  void reconcile(List<String> idsInOrder, int centerIndex) {
    final keep = <String>{};
    for (var i = centerIndex - 1; i <= centerIndex + preloadWindow; i++) {
      if (i >= 0 && i < idsInOrder.length) keep.add(idsInOrder[i]);
    }
    for (final id in _controllers.keys.toList()) {
      if (!keep.contains(id)) {
        _inits.remove(id);
        _controllers[id]?.dispose();
        _controllers.remove(id);
      } else if (centerIndex < 0 ||
          centerIndex >= idsInOrder.length ||
          id != idsInOrder[centerIndex]) {
        _controllers[id]?.pause();
      }
    }
  }

  void disposeAll() {
    _inits.clear();
    for (final c in _controllers.values) {
      c.dispose();
    }
    _controllers.clear();
  }
}
