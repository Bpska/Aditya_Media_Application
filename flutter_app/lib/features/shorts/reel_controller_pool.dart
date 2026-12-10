import 'package:media_kit/media_kit.dart';
import 'package:media_kit_video/media_kit_video.dart';

/// Owns a small pool of [Player]/[VideoController] pairs keyed by short id so
/// only the current reel + the next 2–3 are ever decoding at once (per the
/// "no-lag" Jatra Shorts requirement): pause off-screen players, dispose
/// controllers that fall out of the preload window instead of keeping one
/// per list item.
class ReelControllerPool {
  ReelControllerPool({this.preloadWindow = 3});

  final int preloadWindow;
  final Map<String, Player> _players = {};
  final Map<String, VideoController> _controllers = {};

  VideoController controllerFor(String id, String hlsUrl) {
    final existing = _controllers[id];
    if (existing != null) return existing;
    final player = Player();
    final controller = VideoController(player);
    _players[id] = player;
    _controllers[id] = controller;
    player.open(Media(hlsUrl), play: false);
    return controller;
  }

  Future<void> play(String id) async {
    await _players[id]?.play();
  }

  Future<void> pause(String id) async {
    await _players[id]?.pause();
  }

  Future<void> setMuted(String id, bool muted) async {
    await _players[id]?.setVolume(muted ? 0 : 100);
  }

  /// Pauses everything outside the preload window around [centerIndex] and
  /// disposes controllers that fall far enough outside it to free decoders.
  void reconcile(List<String> idsInOrder, int centerIndex) {
    final keep = <String>{};
    for (var i = centerIndex - 1; i <= centerIndex + preloadWindow; i++) {
      if (i >= 0 && i < idsInOrder.length) keep.add(idsInOrder[i]);
    }
    for (final id in _players.keys.toList()) {
      if (!keep.contains(id)) {
        _players[id]?.dispose();
        _players.remove(id);
        _controllers.remove(id);
      } else if (centerIndex < 0 ||
          centerIndex >= idsInOrder.length ||
          id != idsInOrder[centerIndex]) {
        _players[id]?.pause();
      }
    }
  }

  void disposeAll() {
    for (final p in _players.values) {
      p.dispose();
    }
    _players.clear();
    _controllers.clear();
  }
}
