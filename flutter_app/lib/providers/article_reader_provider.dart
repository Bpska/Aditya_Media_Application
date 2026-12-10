import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';

/// Body font-size scale toggle (A- / A+) on the article detail screen.
final articleFontScaleProvider =
    NotifierProvider<ArticleFontScaleController, double>(
      ArticleFontScaleController.new,
    );

class ArticleFontScaleController extends Notifier<double> {
  static const _min = 0.85;
  static const _max = 1.45;
  static const _step = 0.1;

  @override
  double build() => 1.0;

  void increase() => state = (state + _step).clamp(_min, _max);
  void decrease() => state = (state - _step).clamp(_min, _max);
}

/// Fake "Listen to Audio" player state: play/pause + elapsed-time ticking.
/// Placeholder until a real audio-narration backend/player package is wired in.
class AudioPlayerState {
  const AudioPlayerState({
    this.isPlaying = false,
    this.elapsed = Duration.zero,
    this.total = const Duration(minutes: 3, seconds: 20),
  });
  final bool isPlaying;
  final Duration elapsed;
  final Duration total;

  double get progress => total.inMilliseconds == 0
      ? 0
      : (elapsed.inMilliseconds / total.inMilliseconds).clamp(0, 1);

  AudioPlayerState copyWith({bool? isPlaying, Duration? elapsed}) =>
      AudioPlayerState(
        isPlaying: isPlaying ?? this.isPlaying,
        elapsed: elapsed ?? this.elapsed,
        total: total,
      );
}

final audioPlayerProvider =
    NotifierProvider<AudioPlayerController, AudioPlayerState>(
      AudioPlayerController.new,
    );

class AudioPlayerController extends Notifier<AudioPlayerState> {
  Timer? _ticker;

  @override
  AudioPlayerState build() {
    ref.onDispose(() => _ticker?.cancel());
    return const AudioPlayerState();
  }

  void toggle() {
    if (state.isPlaying) {
      _ticker?.cancel();
      state = state.copyWith(isPlaying: false);
      return;
    }
    state = state.copyWith(isPlaying: true);
    _ticker = Timer.periodic(const Duration(seconds: 1), (_) {
      final next = state.elapsed + const Duration(seconds: 1);
      if (next >= state.total) {
        _ticker?.cancel();
        state = state.copyWith(isPlaying: false, elapsed: state.total);
        return;
      }
      state = state.copyWith(elapsed: next);
    });
  }
}
