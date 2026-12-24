import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/config/app_language.dart';
import '../../core/config/env.dart';
import '../../core/network/dio_client.dart';
import '../../core/theme/app_colors.dart';
import '../../providers/app_providers.dart';
import '../../widgets/design_widgets.dart';

/// In-app Privacy Policy & Terms and Conditions viewer synced live with
/// the Admin Panel (`GET /legal/json`) with clean offline fallback.
class LegalScreen extends ConsumerStatefulWidget {
  const LegalScreen({super.key, this.initialTab});

  final String? initialTab;

  @override
  ConsumerState<LegalScreen> createState() => _LegalScreenState();
}

class _LegalScreenState extends ConsumerState<LegalScreen> {
  late int _tab;
  final Map<String, ({String title, String updated, String content})> _cache = {};
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _tab = widget.initialTab == 'terms' ? 1 : 0;
    Future.microtask(_load);
  }

  String get _slug => _tab == 1 ? 'terms' : 'privacy';

  Future<void> _load() async {
    final slug = _slug;
    if (_cache.containsKey(slug)) {
      setState(() {
        _loading = false;
        _error = null;
      });
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final lang = ref.read(languageProvider);
      final res = await ref
          .read(dioClientProvider)
          .dio
          .get(
            '/legal/json',
            queryParameters: {'slug': slug, 'lang': lang},
            options: Options(
              headers: const {'no-auth': true},
              receiveTimeout: const Duration(seconds: 8),
            ),
          );
      final data = DioClient.unwrap(res) as Map<String, dynamic>;
      if (!mounted) return;
      _cache[slug] = (
        title: data['title'] as String? ??
            (slug == 'terms' ? 'Terms of Service' : 'Privacy Policy'),
        updated: data['updated'] as String? ?? '',
        content: data['content'] as String? ?? '',
      );
      setState(() => _loading = false);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = DioClient.toApiException(e).message;
      });
    }
  }

  Future<void> _openExternal(String url) async {
    final ok = await launchUrl(
      Uri.parse(url),
      mode: LaunchMode.externalApplication,
    );
    if (!ok && mounted) {
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text('Could not open $url')));
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final current = _cache[_slug];
    final fallbackText = _tab == 1
        ? 'By using Aditya Media, you agree to use news, Jatra shorts, auditions, and community features respectfully. Content is published for informational and cultural purposes. Subscription and welfare services are governed by applicable Indian laws.'
        : 'Aditya Media collects your mobile number for authentication and your selected language, Rasi, and notification preferences to personalise your experience. Data is encrypted in transit (HTTPS) and never sold to third parties. Contact ${Env.supportEmail} for privacy requests.';

    return Scaffold(
      appBar: DesignHeader(
        AppLanguage.text(context, 'Privacy & Terms'),
        actions: [
          IconButton(
            tooltip: AppLanguage.text(context, 'Open in browser'),
            icon: const Icon(Icons.open_in_new_rounded, size: 20),
            onPressed: () => _openExternal(
              _tab == 1 ? Env.termsUrl : Env.privacyPolicyUrl,
            ),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 112),
        children: [
          DesignTabs(
            labels: [
              AppLanguage.text(context, 'Privacy Policy'),
              AppLanguage.text(context, 'Terms & Conditions'),
            ],
            selected: _tab,
            onSelected: (i) {
              setState(() => _tab = i);
              _load();
            },
          ),
          const SizedBox(height: 16),
          if (_loading)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 40),
              child: Center(child: CircularProgressIndicator()),
            )
          else
            DesignCard(
              border: true,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Icon(
                        _tab == 1
                            ? Icons.description_outlined
                            : Icons.privacy_tip_outlined,
                        color: AppColors.brown,
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          current?.title ??
                              (_tab == 1
                                  ? AppLanguage.text(
                                      context,
                                      'Terms & Conditions',
                                    )
                                  : AppLanguage.text(
                                      context,
                                      'Privacy Policy',
                                    )),
                          style: t.titleLarge?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ],
                  ),
                  if (current != null && current.updated.isNotEmpty) ...[
                    const SizedBox(height: 4),
                    Text(
                      '${AppLanguage.text(context, 'Last updated')}: ${current.updated}',
                      style: t.bodySmall?.copyWith(color: AppColors.muted),
                    ),
                  ],
                  const SizedBox(height: 12),
                  const Divider(height: 1, color: AppColors.outline),
                  const SizedBox(height: 12),
                  Text(
                    (current != null && current.content.isNotEmpty)
                        ? current.content
                        : fallbackText,
                    style: t.bodyMedium?.copyWith(height: 1.55),
                  ),
                  if (_error != null) ...[
                    const SizedBox(height: 12),
                    Text(
                      AppLanguage.text(
                        context,
                        'Showing offline summary while server is unreachable.',
                      ),
                      style: t.bodySmall?.copyWith(color: AppColors.muted),
                    ),
                  ],
                ],
              ),
            ),
          const SizedBox(height: 16),
          DesignCard(
            border: true,
            onTap: () => _openExternal('mailto:contact@adityamedia.in'),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Icon(
                      Icons.verified_user_outlined,
                      color: AppColors.brown,
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        'Grievance Redressal Officer (DPDP Act, 2023)',
                        style: t.titleSmall?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Text(
                  'Officer: Grievance Redressal Officer, Aditya Media\n'
                  'Email: contact@adityamedia.in\n'
                  'Address: Bhubaneswar, Khordha, Odisha — 751001, India\n'
                  'GSTIN: 21AANCR5316E1ZN\n'
                  'SLA: Acknowledgement within 24 hours · Resolution within 15 days',
                  style: t.bodySmall?.copyWith(height: 1.5),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          DesignCard(
            border: true,
            onTap: () => _openExternal(Env.deleteAccountUrl),
            child: Row(
              children: [
                const Icon(
                  Icons.delete_outline_rounded,
                  color: AppColors.error,
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        AppLanguage.text(context, 'Account & Data Deletion'),
                        style: t.titleSmall?.copyWith(
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      Text(
                        AppLanguage.text(
                          context,
                          'Open web portal to request permanent account deletion',
                        ),
                        style: t.bodySmall,
                      ),
                    ],
                  ),
                ),
                const Icon(
                  Icons.open_in_new_rounded,
                  size: 18,
                  color: AppColors.muted,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
