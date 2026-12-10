import 'package:material_ui/material_ui.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/config/env.dart';
import '../../core/responsive/responsive.dart';
import '../../core/theme/app_spacing.dart';

/// Privacy, terms, data deletion and AI disclosure. Reachable before and after
/// login, as Google Play requires these to be easy to find inside the app.
class LegalScreen extends StatelessWidget {
  const LegalScreen({super.key});

  Future<void> _open(BuildContext context, String url) async {
    final ok = await launchUrl(
      Uri.parse(url),
      mode: LaunchMode.externalApplication,
    );
    if (!ok && context.mounted) {
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text('Could not open $url')));
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Scaffold(
      appBar: AppBar(title: const Text('Privacy & legal')),
      body: ListView(
        padding: context.listPadding,
        children: [
          _tile(
            context,
            Icons.privacy_tip_outlined,
            'Privacy Policy',
            'What we collect and how we use it',
            Env.privacyPolicyUrl,
          ),
          _tile(
            context,
            Icons.description_outlined,
            'Terms of Service',
            'Rules for using Aditya Media',
            Env.termsUrl,
          ),
          _tile(
            context,
            Icons.delete_outline_rounded,
            'Delete account & data',
            'Delete in-app from Profile, or request it on the web',
            Env.deleteAccountUrl,
          ),
          const SizedBox(height: AppSpacing.xl),
          Text('Your data', style: t.titleMedium),
          const SizedBox(height: AppSpacing.sm),
          Text(
            'We collect your mobile number to sign you in, plus your language, rasi and '
            'village choices to personalise content. Data is encrypted in transit (HTTPS). '
            'We do not sell your personal data. You can delete your account and data at any time.',
            style: t.bodyMedium,
          ),
          const SizedBox(height: AppSpacing.xl),
          Text('AI assistant', style: t.titleMedium),
          const SizedBox(height: AppSpacing.sm),
          Text(
            'The in-app assistant uses a third-party AI service to answer questions. Your '
            'messages are sent to that service to generate a reply. Answers can be wrong; '
            'please do not share sensitive personal information in the chat.',
            style: t.bodyMedium,
          ),
          const SizedBox(height: AppSpacing.xl),
          Text('Questions? Contact ${Env.supportEmail}', style: t.bodySmall),
        ],
      ),
    );
  }

  Widget _tile(
    BuildContext context,
    IconData icon,
    String title,
    String sub,
    String url,
  ) {
    return ListTile(
      contentPadding: EdgeInsets.zero,
      leading: Icon(icon),
      title: Text(title),
      subtitle: Text(sub),
      trailing: const Icon(Icons.open_in_new_rounded, size: 18),
      onTap: () => _open(context, url),
    );
  }
}
