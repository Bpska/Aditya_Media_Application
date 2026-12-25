import '../../core/config/rasi_catalog.dart';
import '../../core/config/app_language.dart';
import '../../core/theme/stitch_icons.dart';

import 'package:flutter/services.dart';
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/theme/app_colors.dart';
import '../../core/config/env.dart';
import '../../core/network/dio_client.dart';
import '../../providers/auth_controller.dart';
import '../../providers/app_providers.dart';
import '../../widgets/design_widgets.dart';
import '../discover/discover_screens.dart' show castingMineProvider;

class ProfileScreen extends ConsumerStatefulWidget {
  const ProfileScreen({super.key});
  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted && ref.read(authControllerProvider).user != null) {
        ref.invalidate(castingMineProvider);
      }
    });
  }

  Future<void> _update({
    String? name,
    bool? night,
    bool? notifications,
    bool? dark,
  }) async {
    setState(() => _busy = true);
    try {
      if (dark != null && ref.read(authControllerProvider).user == null) {
        await ref.read(guestThemeProvider.notifier).setDark(dark);
        return;
      }
      await ref
          .read(authControllerProvider.notifier)
          .updatePreferences(
            name: name,
            nightModeEnabled: night,
            darkThemeEnabled: dark,
            notificationsEnabled: notifications,
          );
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _support() async {
    var whatsapp = const String.fromEnvironment('SUPPORT_WHATSAPP');
    var email = Env.supportEmail;
    try {
      final result = await ref
          .read(dioClientProvider)
          .dio
          .get('/engagement/support');
      final contacts = DioClient.unwrap(result) as Map<String, dynamic>;
      whatsapp = contacts['support.whatsapp'] as String? ?? whatsapp;
      email = contacts['support.email'] as String? ?? email;
    } catch (_) {
      // Bundled contacts remain available offline.
    }
    if (!mounted) return;
    final cleanWhatsapp = whatsapp.replaceAll(RegExp(r'[^0-9]'), '');
    try {
      if (cleanWhatsapp.isNotEmpty &&
          await launchUrl(
            Uri.https('wa.me', '/$cleanWhatsapp'),
            mode: LaunchMode.externalApplication,
          )) {
        return;
      }
      if (await launchUrl(Uri(scheme: 'mailto', path: email))) return;
    } catch (_) {
      // Show readable contact when no app handles the link.
    }
    if (mounted) {
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text('Support: $email')));
    }
  }

  Future<void> _language(String code) async {
    final current = ref.read(languageProvider);
    if (current == code) return;
    final label = switch (code) {
      'od' => 'ଓଡ଼ିଆ (Odia)',
      'hi' => 'हिन्दी (Hindi)',
      _ => 'English',
    };
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogCtx) => AlertDialog(
        title: Text(AppLanguage.text(context, 'Change Language?')),
        content: Text(
          '${AppLanguage.text(context, 'Switch app language to')} $label?',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogCtx).pop(false),
            child: Text(AppLanguage.text(context, 'Cancel')),
          ),
          TextButton(
            onPressed: () => Navigator.of(dialogCtx).pop(true),
            child: Text(AppLanguage.text(context, 'Yes, Change')),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    setState(() => _busy = true);
    try {
      await ref.read(languageProvider.notifier).setLanguage(code);
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(error.toString())));
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authControllerProvider);
    final user = auth.user;
    final theme = Theme.of(context);
    final t = theme.textTheme;
    final isDark = theme.brightness == Brightness.dark;
    final lang = ref.watch(languageProvider);
    final dark = user?.darkThemeEnabled ?? ref.watch(guestThemeProvider);
    final dividerColor = isDark ? theme.dividerColor : AppColors.outline;
    final cardBg = isDark ? AppColors.darkSurface : Colors.white;
    final rasiEntry = user?.myRasi == null
        ? null
        : RasiCatalog.byKey(user!.myRasi!);
    final rasiIndex = rasiEntry == null
        ? -1
        : RasiCatalog.all.indexOf(rasiEntry);

    return Scaffold(
      backgroundColor: isDark ? AppColors.darkBg : AppColors.n50,
      appBar: DesignHeader(
        'Profile & Settings',
        actions: [
          if (user != null)
            IconButton(
              tooltip: AppLanguage.text(context, 'Edit Profile'),
              onPressed: _busy ? null : () => context.push('/profile/edit'),
              icon: const Icon(StitchIcons.edit_outlined, size: 20),
            ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(castingMineProvider);
          try {
            await ref.read(castingMineProvider.future);
          } catch (_) {}
        },
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 108),
          children: [
          // Paytm-style Royal Blue → Deep Navy Account Card
          Container(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(20),
              gradient: const LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [
                  AppColors.brownDeep,
                  AppColors.brown,
                  Color(0xFF0057C2),
                ],
              ),
              boxShadow: [
                BoxShadow(
                  color: AppColors.brown.withValues(alpha: 0.22),
                  blurRadius: 20,
                  offset: const Offset(0, 8),
                ),
              ],
            ),
            child: Column(
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(18, 18, 18, 16),
                  child: Row(
                    children: [
                      Container(
                        width: 64,
                        height: 64,
                        padding: const EdgeInsets.all(2.5),
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          gradient: const LinearGradient(
                            colors: [AppColors.amber, Colors.white],
                          ),
                          boxShadow: [
                            BoxShadow(
                              color: AppColors.amber.withValues(alpha: 0.35),
                              blurRadius: 10,
                            ),
                          ],
                        ),
                        child: CircleAvatar(
                          backgroundColor: AppColors.brownDeep,
                          backgroundImage: user?.avatarUrl == null
                              ? null
                              : NetworkImage(user!.avatarUrl!),
                          child: user?.avatarUrl == null
                              ? Text(
                                  user?.name?.isNotEmpty == true
                                      ? user!.name![0].toUpperCase()
                                      : 'A',
                                  style: t.headlineSmall?.copyWith(
                                    color: Colors.white,
                                    fontWeight: FontWeight.w700,
                                  ),
                                )
                              : null,
                        ),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Flexible(
                                  child: Text(
                                    user?.name ?? 'Aditya Media Member',
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: t.titleLarge?.copyWith(
                                      color: Colors.white,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ),
                                if (user != null && user.isSubscribed) ...[
                                  const SizedBox(width: 6),
                                  const Icon(
                                    Icons.workspace_premium_rounded,
                                    size: 18,
                                    color: Color(0xFF1D9BF0),
                                  ),
                                  const SizedBox(width: 4),
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 7,
                                      vertical: 2,
                                    ),
                                    decoration: BoxDecoration(
                                      color: AppColors.amber.withValues(
                                        alpha: 0.22,
                                      ),
                                      borderRadius: BorderRadius.circular(99),
                                      border: Border.all(
                                        color: AppColors.amber.withValues(
                                          alpha: 0.65,
                                        ),
                                      ),
                                    ),
                                    child: Text(
                                      'PLAN ACTIVE',
                                      style: t.labelSmall?.copyWith(
                                        fontSize: 9.5,
                                        letterSpacing: 0.5,
                                        color: Colors.white,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                  ),
                                ],
                              ],
                            ),
                            const SizedBox(height: 4),
                            Text(
                              user == null
                                  ? 'Sign in with your mobile number to sync rewards & auditions'
                                  : [
                                      if (user.phone.isNotEmpty) user.phone,
                                      if (user.district != null)
                                        '${user.district}, Odisha',
                                    ].join(' · '),
                              style: t.bodySmall?.copyWith(
                                color: Colors.white.withValues(alpha: 0.86),
                              ),
                            ),
                            if (user?.email != null &&
                                user!.email!.isNotEmpty) ...[
                              const SizedBox(height: 2),
                              Text(
                                user.email!,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: t.bodySmall?.copyWith(
                                  fontSize: 11.5,
                                  color: AppColors.amber,
                                ),
                              ),
                            ],
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                if (user != null)
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 12,
                    ),
                    decoration: BoxDecoration(
                      color: Colors.black.withValues(alpha: 0.18),
                      borderRadius: const BorderRadius.vertical(
                        bottom: Radius.circular(20),
                      ),
                    ),
                    child: Row(
                      children: [
                        _statMetric(
                          context,
                          label: AppLanguage.text(context, 'Reward Points'),
                          value: '${user.points}',
                          icon: Icons.stars_rounded,
                          accent: AppColors.gold,
                          onTap: () => context.push('/rewards'),
                        ),
                        Container(
                          width: 1,
                          height: 28,
                          color: Colors.white.withValues(alpha: 0.16),
                        ),
                        _statMetric(
                          context,
                          label: AppLanguage.text(context, 'Daily Streak'),
                          value: '${user.streakCount}d',
                          icon: Icons.local_fire_department_rounded,
                          accent: AppColors.amber,
                          onTap: () => context.push('/rewards'),
                        ),
                      ],
                    ),
                  ),
              ],
            ),
          ),

          if (user == null) ...[
            const SizedBox(height: 14),
            DesignButton(
              'Sign In with Mobile OTP',
              icon: StitchIcons.arrow_forward,
              onPressed: () => context.go('/login'),
            ),
          ],

          const SizedBox(height: 16),
          DesignCard(
            padding: EdgeInsets.zero,
            onTap: () => context.push('/profile/activity'),
            child: const ListTile(
              leading: Icon(Icons.history_rounded),
              title: Text('Recent Activity'),
              subtitle: Text('Applied auditions, saved & liked items'),
              trailing: Icon(Icons.chevron_right_rounded),
            ),
          ),
          if (user != null) ...[
            const SizedBox(height: 20),
            _buildAuditionsSection(
              context,
              cardBg: cardBg,
              dividerColor: dividerColor,
              isDark: isDark,
            ),
          ],
          const SizedBox(height: 20),
          _sectionTitle(context, 'LANGUAGE & DISPLAY'),
          const SizedBox(height: 8),
          _groupCard(
            cardBg: cardBg,
            borderColor: dividerColor,
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        _iconBadge(
                          Icons.translate_rounded,
                          bg: AppColors.amber.withValues(alpha: 0.14),
                          fg: isDark ? AppColors.amber : AppColors.brown,
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                AppLanguage.text(context, 'Language'),
                                style: t.titleMedium?.copyWith(
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              Text(
                                'Choose your preferred app language',
                                style: t.bodySmall,
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Container(
                      padding: const EdgeInsets.all(4),
                      decoration: BoxDecoration(
                        color: isDark
                            ? AppColors.darkSurface
                            : const Color(0xFFEFF5FD),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: dividerColor),
                      ),
                      child: Row(
                        children: [
                          for (final opt in const [
                            ('od', 'ଓଡ଼ିଆ', 'Odia'),
                            ('en', 'English', 'EN'),
                            ('hi', 'हिन्दी', 'Hindi'),
                          ]) ...[
                            if (opt.$1 != 'od') const SizedBox(width: 4),
                            Expanded(
                              child: InkWell(
                                borderRadius: BorderRadius.circular(9),
                                onTap: _busy ? null : () => _language(opt.$1),
                                child: AnimatedContainer(
                                  duration: const Duration(milliseconds: 180),
                                  padding: const EdgeInsets.symmetric(
                                    vertical: 9,
                                  ),
                                  decoration: BoxDecoration(
                                    borderRadius: BorderRadius.circular(9),
                                    gradient: lang == opt.$1
                                        ? const LinearGradient(
                                            colors: [
                                              AppColors.amber,
                                              AppColors.brown,
                                            ],
                                          )
                                        : null,
                                    boxShadow: lang == opt.$1
                                        ? [
                                            BoxShadow(
                                              color: AppColors.brown.withValues(
                                                alpha: 0.22,
                                              ),
                                              blurRadius: 6,
                                              offset: const Offset(0, 2),
                                            ),
                                          ]
                                        : null,
                                  ),
                                  child: Text(
                                    opt.$2,
                                    textAlign: TextAlign.center,
                                    style: t.labelLarge?.copyWith(
                                      fontSize: 12.5,
                                      fontWeight: lang == opt.$1
                                          ? FontWeight.w700
                                          : FontWeight.w500,
                                      color: lang == opt.$1
                                          ? Colors.white
                                          : (isDark
                                                ? Colors.white70
                                                : AppColors.muted),
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              Divider(height: 1, color: dividerColor),
              _toggleRow(
                context,
                icon: Icons.dark_mode_rounded,
                iconBg: const Color(0xFF002E9E).withValues(alpha: 0.12),
                iconFg: isDark ? AppColors.amber : AppColors.brown,
                title: AppLanguage.text(context, 'Dark Mode'),
                subtitle: AppLanguage.text(
                  context,
                  'Comfortable dark theme for night reading',
                ),
                value: dark == true,
                onChanged: _busy ? null : (v) => _update(dark: v),
              ),
            ],
          ),

          const SizedBox(height: 20),
          _sectionTitle(context, 'PERSONALISATION & ALERTS'),
          const SizedBox(height: 8),
          _groupCard(
            cardBg: cardBg,
            borderColor: dividerColor,
            children: [
              InkWell(
                onTap: () => context.push('/astrology'),
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 13,
                  ),
                  child: Row(
                    children: [
                      if (rasiIndex >= 0)
                        ClipOval(
                          child: Image.asset(
                            'assets/rasi/rasi_$rasiIndex.png',
                            width: 36,
                            height: 36,
                            fit: BoxFit.cover,
                            cacheWidth: 96,
                          ),
                        )
                      else
                        _iconBadge(
                          Icons.wb_sunny_outlined,
                          bg: AppColors.gold.withValues(alpha: 0.16),
                          fg: const Color(0xFFB45309),
                        ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              AppLanguage.text(context, 'My Rasi'),
                              style: t.titleMedium?.copyWith(
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            Text(
                              rasiEntry == null
                                  ? 'Select your zodiac sign for daily predictions'
                                  : '${rasiEntry.odia} · ${rasiEntry.key} (${rasiEntry.english})',
                              style: t.bodySmall,
                            ),
                          ],
                        ),
                      ),
                      const Icon(
                        StitchIcons.chevron_right,
                        size: 18,
                        color: AppColors.muted,
                      ),
                    ],
                  ),
                ),
              ),
              Divider(height: 1, color: dividerColor),
              _toggleRow(
                context,
                icon: Icons.notifications_active_rounded,
                iconBg: AppColors.success.withValues(alpha: 0.14),
                iconFg: AppColors.success,
                title: AppLanguage.text(context, 'Push Notifications'),
                subtitle: 'Audition openings, breaking news & Rasi updates',
                value: user?.notificationsEnabled ?? true,
                onChanged: user == null || _busy
                    ? null
                    : (v) => _update(notifications: v),
              ),
              Divider(height: 1, color: dividerColor),
              _toggleRow(
                context,
                icon: Icons.bedtime_rounded,
                iconBg: const Color(0xFF6366F1).withValues(alpha: 0.14),
                iconFg: const Color(0xFF4F46E5),
                title: AppLanguage.text(context, 'Notification Snooze'),
                subtitle: 'Quiet hours from 10:30 PM to 7:00 AM IST',
                value: user?.nightModeEnabled ?? false,
                onChanged: user == null || _busy
                    ? null
                    : (v) => _update(night: v),
              ),
            ],
          ),

          const SizedBox(height: 20),
          _sectionTitle(context, 'HELP, SECURITY & LEGAL'),
          const SizedBox(height: 8),
          _groupCard(
            cardBg: cardBg,
            borderColor: dividerColor,
            children: [
              _navRow(
                context,
                icon: StitchIcons.support_agent,
                iconBg: AppColors.success.withValues(alpha: 0.14),
                iconFg: AppColors.success,
                title: AppLanguage.text(
                  context,
                  '24×7 Help & WhatsApp Support',
                ),
                subtitle: 'Chat directly with the Aditya Media support desk',
                onTap: _support,
              ),
              Divider(height: 1, color: dividerColor),
              _navRow(
                context,
                icon: StitchIcons.policy,
                iconBg: AppColors.brown.withValues(alpha: 0.10),
                iconFg: isDark ? AppColors.amber : AppColors.brown,
                title: AppLanguage.text(context, 'Privacy Policy'),
                subtitle: AppLanguage.text(
                  context,
                  'DPDP Act 2023 compliant data protection',
                ),
                onTap: () => context.push('/legal?tab=privacy'),
              ),
              Divider(height: 1, color: dividerColor),
              _navRow(
                context,
                icon: Icons.description_outlined,
                iconBg: AppColors.amber.withValues(alpha: 0.14),
                iconFg: isDark ? AppColors.amber : AppColors.brown,
                title: AppLanguage.text(context, 'Terms & Conditions'),
                subtitle: AppLanguage.text(
                  context,
                  'Platform rules & user guidelines',
                ),
                onTap: () => context.push('/legal?tab=terms'),
              ),
              Divider(height: 1, color: dividerColor),
              _navRow(
                context,
                icon: Icons.delete_outline_rounded,
                iconBg: AppColors.error.withValues(alpha: 0.12),
                iconFg: AppColors.error,
                title: AppLanguage.text(context, 'Account & Data Deletion'),
                subtitle: AppLanguage.text(
                  context,
                  'Open web portal to request permanent account deletion',
                ),
                onTap: () => launchUrl(
                  Uri.parse(Env.deleteAccountUrl),
                  mode: LaunchMode.externalApplication,
                ),
              ),
            ],
          ),

          const SizedBox(height: 24),
          SizedBox(
            width: double.infinity,
            child: OutlinedButton.icon(
              style: OutlinedButton.styleFrom(
                padding: const EdgeInsets.symmetric(vertical: 13),
                backgroundColor: cardBg,
                foregroundColor: AppColors.error,
                side: BorderSide(
                  color: AppColors.error.withValues(alpha: 0.35),
                ),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
                textStyle: t.labelLarge?.copyWith(fontWeight: FontWeight.w700),
              ),
              onPressed: () =>
                  ref.read(authControllerProvider.notifier).logout(),
              icon: const Icon(StitchIcons.logout, size: 18),
              label: Text(
                user == null
                    ? AppLanguage.text(context, 'Back to Sign In')
                    : AppLanguage.text(context, 'Sign Out'),
              ),
            ),
          ),
          const SizedBox(height: 12),
          Center(
            child: Text(
              'Aditya Media · Odisha Digital Platform · v1.0',
              style: t.bodySmall?.copyWith(fontSize: 11.5),
            ),
          ),
        ],
      ),
      ),
    );
  }

  Widget _statMetric(
    BuildContext context, {
    required String label,
    required String value,
    required IconData icon,
    required Color accent,
    required VoidCallback onTap,
  }) {
    final t = Theme.of(context).textTheme;
    return Expanded(
      child: InkWell(
        onTap: onTap,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(icon, size: 15, color: accent),
                const SizedBox(width: 4),
                Text(
                  value,
                  style: t.titleMedium?.copyWith(
                    color: Colors.white,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 2),
            Text(
              label,
              style: t.labelSmall?.copyWith(
                fontSize: 10.5,
                color: Colors.white.withValues(alpha: 0.76),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _sectionTitle(BuildContext context, String title) => Padding(
    padding: const EdgeInsets.symmetric(horizontal: 4),
    child: Text(
      title,
      style: Theme.of(context).textTheme.labelSmall?.copyWith(
        letterSpacing: 0.8,
        fontWeight: FontWeight.w700,
        color: AppColors.muted,
      ),
    ),
  );

  Widget _groupCard({
    required Color cardBg,
    required Color borderColor,
    required List<Widget> children,
  }) => Container(
    decoration: BoxDecoration(
      color: cardBg,
      borderRadius: BorderRadius.circular(16),
      border: Border.all(color: borderColor),
      boxShadow: [
        BoxShadow(
          color: AppColors.brown.withValues(alpha: 0.04),
          blurRadius: 12,
          offset: const Offset(0, 4),
        ),
      ],
    ),
    clipBehavior: Clip.antiAlias,
    child: Column(children: children),
  );

  Widget _iconBadge(IconData icon, {required Color bg, required Color fg}) =>
      Container(
        width: 36,
        height: 36,
        decoration: BoxDecoration(
          color: bg,
          borderRadius: BorderRadius.circular(10),
        ),
        child: Icon(icon, color: fg, size: 19),
      );

  Widget _navRow(
    BuildContext context, {
    required IconData icon,
    required Color iconBg,
    required Color iconFg,
    required String title,
    String? subtitle,
    String? trailingText,
    VoidCallback? onTap,
  }) {
    final t = Theme.of(context).textTheme;
    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 13),
        child: Row(
          children: [
            _iconBadge(icon, bg: iconBg, fg: iconFg),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    AppLanguage.text(context, title),
                    style: t.titleMedium?.copyWith(fontWeight: FontWeight.w600),
                  ),
                  if (subtitle != null) Text(subtitle, style: t.bodySmall),
                ],
              ),
            ),
            if (trailingText != null) ...[
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                decoration: BoxDecoration(
                  color: AppColors.amber.withValues(alpha: 0.14),
                  borderRadius: BorderRadius.circular(99),
                ),
                child: Text(
                  trailingText,
                  style: t.labelSmall?.copyWith(
                    color: AppColors.brown,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              const SizedBox(width: 6),
            ],
            const Icon(
              StitchIcons.chevron_right,
              size: 18,
              color: AppColors.muted,
            ),
          ],
        ),
      ),
    );
  }

  Widget _toggleRow(
    BuildContext context, {
    required IconData icon,
    required Color iconBg,
    required Color iconFg,
    required String title,
    required String subtitle,
    required bool value,
    required ValueChanged<bool>? onChanged,
  }) {
    final t = Theme.of(context).textTheme;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
      child: Row(
        children: [
          _iconBadge(icon, bg: iconBg, fg: iconFg),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: t.titleMedium?.copyWith(fontWeight: FontWeight.w600),
                ),
                Text(subtitle, style: t.bodySmall),
              ],
            ),
          ),
          Switch.adaptive(
            value: value,
            activeTrackColor: AppColors.amber,
            activeThumbColor: Colors.white,
            onChanged: onChanged,
          ),
        ],
      ),
    );
  }

  Future<void> _removeSavedAudition(String opportunityId) async {
    try {
      await ref
          .read(dioClientProvider)
          .dio
          .delete('/opportunities/$opportunityId/save');
      if (mounted) {
        ref.invalidate(castingMineProvider);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Removed from saved auditions')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(DioClient.toApiException(e).message)),
        );
      }
    }
  }

  (String, Color) _auditionStatusStyle(String raw) {
    switch (raw.toLowerCase()) {
      case 'accepted':
        return ('Accepted', AppColors.success);
      case 'reviewing':
        return ('Under Review', const Color(0xFF0B46A8));
      case 'declined':
        return ('Declined', AppColors.crimson);
      default:
        return ('Submitted', AppColors.amber);
    }
  }

  Widget _buildAuditionsSection(
    BuildContext context, {
    required Color cardBg,
    required Color dividerColor,
    required bool isDark,
  }) {
    final t = Theme.of(context).textTheme;
    final mine = ref.watch(castingMineProvider);
    final applications =
        (mine.asData?.value['applications'] as List?) ?? const [];
    final saved = (mine.asData?.value['saved'] as List?) ?? const [];
    final appliedIds = {
      for (final a in applications)
        if (a is Map && a['opportunityId'] != null)
          a['opportunityId'].toString(),
    };

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            _sectionTitle(context, 'MY AUDITIONS'),
            TextButton(
              style: TextButton.styleFrom(
                visualDensity: VisualDensity.compact,
                padding: const EdgeInsets.symmetric(horizontal: 8),
              ),
              onPressed: () => context.push('/opportunities'),
              child: Text(
                'Browse All',
                style: t.labelSmall?.copyWith(
                  color: AppColors.brown,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 6),
        if (mine.isLoading && !mine.hasValue)
          _groupCard(
            cardBg: cardBg,
            borderColor: dividerColor,
            children: const [
              Padding(
                padding: EdgeInsets.all(20),
                child: Center(
                  child: SizedBox(
                    width: 22,
                    height: 22,
                    child: CircularProgressIndicator(strokeWidth: 2.2),
                  ),
                ),
              ),
            ],
          )
        else if (mine.hasError && !mine.hasValue)
          _groupCard(
            cardBg: cardBg,
            borderColor: dividerColor,
            children: [
              Padding(
                padding: const EdgeInsets.all(16),
                child: Row(
                  children: [
                    const Icon(
                      Icons.error_outline_rounded,
                      color: AppColors.crimson,
                      size: 20,
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        DioClient.toApiException(mine.error!).message,
                        style: t.bodySmall?.copyWith(color: AppColors.crimson),
                      ),
                    ),
                    TextButton(
                      onPressed: () => ref.invalidate(castingMineProvider),
                      child: const Text('Retry'),
                    ),
                  ],
                ),
              ),
            ],
          )
        else ...[
          // 1. Saved Auditions Card (First)
          _groupCard(
            cardBg: cardBg,
            borderColor: dividerColor,
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 10),
                child: Row(
                  children: [
                    _iconBadge(
                      StitchIcons.bookmark_outline,
                      bg: AppColors.amber.withValues(alpha: 0.16),
                      fg: AppColors.amber,
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        'Saved Auditions',
                        style: t.titleSmall?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 2,
                      ),
                      decoration: BoxDecoration(
                        color: AppColors.amber.withValues(alpha: 0.16),
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Text(
                        '${saved.length}',
                        style: t.labelSmall?.copyWith(
                          color: AppColors.brown,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              if (saved.isEmpty)
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 0, 16, 14),
                  child: Text(
                    'Bookmark auditions on the Auditions page to see them saved here.',
                    style: t.bodySmall?.copyWith(color: AppColors.muted),
                  ),
                )
              else
                for (int i = 0; i < saved.length; i++) ...[
                  Divider(height: 1, color: dividerColor),
                  Builder(
                    builder: (_) {
                      final row = saved[i] as Map<String, dynamic>;
                      final opp =
                          (row['opportunity'] as Map<String, dynamic>?) ??
                          const {};
                      final oppId =
                          (row['opportunityId'] ?? opp['id'])?.toString() ?? '';
                      final title =
                          (opp['title'] as String?) ?? 'Acting Audition';
                      final location = (opp['location'] as String?) ?? '';
                      final deadlineRaw = opp['deadline']?.toString();
                      final deadline = deadlineRaw != null
                          ? DateTime.tryParse(deadlineRaw)?.toLocal()
                          : null;
                      final alreadyApplied = appliedIds.contains(oppId);
                      final open =
                          deadline == null || deadline.isAfter(DateTime.now());

                      return Padding(
                        padding: const EdgeInsets.fromLTRB(16, 10, 10, 10),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    title,
                                    style: t.titleSmall?.copyWith(
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    [
                                      if (location.isNotEmpty) location,
                                      if (deadline != null)
                                        'Due ${DateFormat('dd MMM').format(deadline)}',
                                    ].join(' · '),
                                    style: t.bodySmall?.copyWith(
                                      color: AppColors.muted,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            if (!alreadyApplied && open && oppId.isNotEmpty)
                              TextButton(
                                style: TextButton.styleFrom(
                                  visualDensity: VisualDensity.compact,
                                ),
                                onPressed: () async {
                                  final ok = await context.push<bool>(
                                    '/opportunities/$oppId/apply',
                                    extra: {
                                      'title': title,
                                      'location': location,
                                    },
                                  );
                                  if (ok == true && mounted) {
                                    ref.invalidate(castingMineProvider);
                                  }
                                },
                                child: Text(
                                  'Apply',
                                  style: t.labelSmall?.copyWith(
                                    color: AppColors.brown,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              )
                            else if (alreadyApplied)
                              Padding(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 6,
                                ),
                                child: Text(
                                  'Applied',
                                  style: t.labelSmall?.copyWith(
                                    color: AppColors.success,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                            if (oppId.isNotEmpty)
                              IconButton(
                                tooltip: 'Remove saved audition',
                                icon: const Icon(
                                  Icons.bookmark_remove_outlined,
                                  size: 19,
                                  color: AppColors.muted,
                                ),
                                onPressed: () => _removeSavedAudition(oppId),
                              ),
                          ],
                        ),
                      );
                    },
                  ),
                ],
            ],
          ),

          const SizedBox(height: 12),

          // 2. Applied Auditions Card
          _groupCard(
            cardBg: cardBg,
            borderColor: dividerColor,
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 10),
                child: Row(
                  children: [
                    _iconBadge(
                      Icons.movie_creation_outlined,
                      bg: AppColors.brown.withValues(alpha: 0.12),
                      fg: AppColors.brown,
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        'Applied Auditions',
                        style: t.titleSmall?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 2,
                      ),
                      decoration: BoxDecoration(
                        color: AppColors.brown.withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Text(
                        '${applications.length}',
                        style: t.labelSmall?.copyWith(
                          color: AppColors.brown,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              if (applications.isEmpty)
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 0, 16, 14),
                  child: Text(
                    'You have not applied to any audition yet. Tap Browse All to apply.',
                    style: t.bodySmall?.copyWith(color: AppColors.muted),
                  ),
                )
              else
                for (int i = 0; i < applications.length; i++) ...[
                  Divider(height: 1, color: dividerColor),
                  Builder(
                    builder: (_) {
                      final app =
                          applications[i] as Map<String, dynamic>;
                      final opp =
                          (app['opportunity'] as Map<String, dynamic>?) ??
                          const {};
                      final title =
                          (opp['title'] as String?) ?? 'Acting Audition';
                      final location = (opp['location'] as String?) ?? '';
                      final serial =
                          (app['serialNumber'] as String?)?.trim() ?? '';
                      final statusRaw =
                          (app['status'] as String?) ?? 'submitted';
                      final appliedDate = DateTime.tryParse(
                        app['createdAt']?.toString() ?? '',
                      )?.toLocal();
                      final note =
                          (app['reviewerNote'] as String?)?.trim() ?? '';
                      final (statusLabel, statusColor) =
                          _auditionStatusStyle(statusRaw);
                      return Padding(
                        padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        title,
                                        style: t.titleSmall?.copyWith(
                                          fontWeight: FontWeight.w700,
                                        ),
                                      ),
                                      if (location.isNotEmpty ||
                                          appliedDate != null) ...[
                                        const SizedBox(height: 2),
                                        Text(
                                          [
                                            if (location.isNotEmpty) location,
                                            if (appliedDate != null)
                                              'Applied ${DateFormat('dd MMM yyyy').format(appliedDate)}',
                                          ].join(' · '),
                                          style: t.bodySmall?.copyWith(
                                            color: AppColors.muted,
                                          ),
                                        ),
                                      ],
                                    ],
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 9,
                                    vertical: 3,
                                  ),
                                  decoration: BoxDecoration(
                                    color: statusColor.withValues(alpha: 0.14),
                                    borderRadius: BorderRadius.circular(999),
                                  ),
                                  child: Text(
                                    statusLabel,
                                    style: t.labelSmall?.copyWith(
                                      color: statusColor,
                                      fontWeight: FontWeight.w700,
                                      fontSize: 10.5,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            if (serial.isNotEmpty) ...[
                              const SizedBox(height: 8),
                              InkWell(
                                borderRadius: BorderRadius.circular(8),
                                onTap: () {
                                  Clipboard.setData(
                                    ClipboardData(text: serial),
                                  );
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    SnackBar(
                                      content: Text(
                                        'Copied Serial Number: $serial',
                                      ),
                                    ),
                                  );
                                },
                                child: Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 10,
                                    vertical: 5,
                                  ),
                                  decoration: BoxDecoration(
                                    color: isDark
                                        ? Colors.white.withValues(alpha: 0.08)
                                        : AppColors.n50,
                                    borderRadius: BorderRadius.circular(8),
                                    border: Border.all(color: dividerColor),
                                  ),
                                  child: Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Text(
                                        'Serial: $serial',
                                        style: t.labelSmall?.copyWith(
                                          fontFamily: 'monospace',
                                          fontWeight: FontWeight.w700,
                                          color: isDark
                                              ? Colors.white
                                              : AppColors.brownDeep,
                                        ),
                                      ),
                                      const SizedBox(width: 6),
                                      const Icon(
                                        Icons.copy_rounded,
                                        size: 13,
                                        color: AppColors.muted,
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ],
                            if (note.isNotEmpty) ...[
                              const SizedBox(height: 6),
                              Text(
                                'Note: $note',
                                style: t.bodySmall?.copyWith(
                                  color: AppColors.muted,
                                  fontStyle: FontStyle.italic,
                                ),
                              ),
                            ],
                          ],
                        ),
                      );
                    },
                  ),
                ],
            ],
          ),
        ],
      ],
    );
  }
}
