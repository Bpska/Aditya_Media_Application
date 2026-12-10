import 'dart:async';

import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_spacing.dart';

/// Amber breaking-news ticker banner: auto-scrolling single-line headline strip.
/// Spec section 5 (Home Feed).
class TickerBanner extends StatefulWidget {
  const TickerBanner({super.key, required this.headlines});
  final List<String> headlines;

  @override
  State<TickerBanner> createState() => _TickerBannerState();
}

class _TickerBannerState extends State<TickerBanner> {
  final _scroll = ScrollController();
  Timer? _timer;
  double _offset = 0;

  @override
  void initState() {
    super.initState();
    if (widget.headlines.isNotEmpty) {
      _timer = Timer.periodic(const Duration(milliseconds: 40), (_) {
        if (!_scroll.hasClients) return;
        _offset += 1.2;
        final max = _scroll.position.maxScrollExtent;
        if (max <= 0) return;
        if (_offset >= max) _offset = 0;
        _scroll.jumpTo(_offset);
      });
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    _scroll.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (widget.headlines.isEmpty) return const SizedBox.shrink();
    return Container(
      color: AppColors.amber,
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.md,
        vertical: AppSpacing.sm,
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.symmetric(
              horizontal: AppSpacing.sm,
              vertical: 2,
            ),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(AppSpacing.rSm),
            ),
            child: const Text(
              'BREAKING',
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w800,
                color: AppColors.amber,
              ),
            ),
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: SingleChildScrollView(
              controller: _scroll,
              scrollDirection: Axis.horizontal,
              physics: const NeverScrollableScrollPhysics(),
              child: Row(
                children: [
                  for (final h in widget.headlines) ...[
                    Text(
                      h,
                      style: const TextStyle(
                        color: Colors.white,
                        fontWeight: FontWeight.w600,
                        fontSize: 13,
                      ),
                    ),
                    const SizedBox(width: AppSpacing.xxl),
                  ],
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
