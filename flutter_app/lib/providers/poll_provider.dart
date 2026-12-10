import 'package:flutter_riverpod/flutter_riverpod.dart';

/// Placeholder in-feed community poll state until a polls repository exists.
/// Mirrors the Notifier pattern used by [FeedController] / [RewardsController].
class PollOption {
  const PollOption({required this.label, required this.votes});
  final String label;
  final int votes;
}

class PollState {
  const PollState({
    required this.question,
    required this.options,
    this.selectedIndex,
    this.voted = false,
  });
  final String question;
  final List<PollOption> options;
  final int? selectedIndex;
  final bool voted;

  int get totalVotes => options.fold(0, (sum, o) => sum + o.votes);

  PollState copyWith({
    int? selectedIndex,
    bool? voted,
    List<PollOption>? options,
  }) => PollState(
    question: question,
    options: options ?? this.options,
    selectedIndex: selectedIndex ?? this.selectedIndex,
    voted: voted ?? this.voted,
  );
}

final communityPollProvider =
    NotifierProvider<CommunityPollController, PollState>(
      CommunityPollController.new,
    );

class CommunityPollController extends Notifier<PollState> {
  @override
  PollState build() => const PollState(
    question: 'ଆପଣ ଏହି ବର୍ଷ କେଉଁ ଜାତ୍ରା ଦେଖିବାକୁ ଅପେକ୍ଷା କରୁଛନ୍ତି?',
    options: [
      PollOption(label: 'ରାମଲୀଳା ଜାତ୍ରା', votes: 182),
      PollOption(label: 'ଦାଶକାଠିଆ ଜାତ୍ରା', votes: 96),
      PollOption(label: 'ପାଳା ଯାତ୍ରା', votes: 54),
    ],
  );

  void select(int index) {
    if (state.voted) return;
    state = state.copyWith(selectedIndex: index);
  }

  void vote() {
    final i = state.selectedIndex;
    if (i == null || state.voted) return;
    final updated = [
      for (var j = 0; j < state.options.length; j++)
        j == i
            ? PollOption(
                label: state.options[j].label,
                votes: state.options[j].votes + 1,
              )
            : state.options[j],
    ];
    state = state.copyWith(options: updated, voted: true);
  }
}
