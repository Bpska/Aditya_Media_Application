import 'package:material_ui/material_ui.dart';
import 'package:url_launcher/url_launcher.dart';

import '../core/theme/app_colors.dart';
import '../core/theme/app_spacing.dart';

/// Reusable green "share on WhatsApp" pill used across Astrology, Article,
/// Community-poll and Greeting-card screens (design spec: green WhatsApp CTA).
/// Opens `wa.me` with the given [text] pre-filled; the user picks a contact.
class WhatsAppShareButton extends StatelessWidget {
  const WhatsAppShareButton({
    super.key,
    required this.label,
    required this.text,
    this.expand = true,
  });

  final String label;
  final String text;
  final bool expand;

  Future<void> _share() async {
    final uri = Uri.parse('https://wa.me/?text=${Uri.encodeComponent(text)}');
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  @override
  Widget build(BuildContext context) {
    final button = FilledButton.icon(
      style: FilledButton.styleFrom(
        backgroundColor: AppColors.success,
        foregroundColor: AppColors.n0,
        minimumSize: const Size.fromHeight(48),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppSpacing.rPill),
        ),
      ),
      onPressed: _share,
      icon: const Icon(Icons.chat_rounded, size: 20),
      label: Text(label),
    );
    return expand ? SizedBox(width: double.infinity, child: button) : button;
  }
}
