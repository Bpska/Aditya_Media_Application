import '../../core/config/rasi_catalog.dart';
import '../../core/config/app_language.dart';
import '../../core/theme/stitch_icons.dart';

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

class ProfileScreen extends ConsumerStatefulWidget {
  const ProfileScreen({super.key});
  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  bool _busy = false;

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

  Future<void> _followedTroupes() async {
    final troupes = ref.read(userRepositoryProvider).followedTroupes();
    await showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (sheet) => SafeArea(
        child: FutureBuilder(
          future: troupes,
          builder: (context, snapshot) {
            if (snapshot.connectionState != ConnectionState.done) {
              return const SizedBox(
                height: 100,
                child: Center(child: CircularProgressIndicator()),
              );
            }
            if (snapshot.hasError) {
              return ListTile(
                title: const Text('Could not load followed troupes'),
                subtitle: Text(snapshot.error.toString()),
              );
            }
            final items = snapshot.data!;
            if (items.isEmpty) {
              return const ListTile(
                title: Text('You have not followed any troupes yet.'),
              );
            }
            return ListView(
              shrinkWrap: true,
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 36),
              children: [
                for (final troupe in items)
                  ListTile(
                    title: Text(troupe.name),
                    subtitle: troupe.district == null
                        ? null
                        : Text(troupe.district!),
                  ),
              ],
            );
          },
        ),
      ),
    );
  }

  Future<void> _edit() async {
    final controller = TextEditingController(
      text: ref.read(authControllerProvider).user?.name ?? '',
    );
    final value = await showDialog<String>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('Edit Name'),
        content: TextField(
          controller: controller,
          autofocus: true,
          maxLength: 80,
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(c),
            child: Text(AppLanguage.text(context, 'Cancel')),
          ),
          TextButton(
            onPressed: () => Navigator.pop(c, controller.text.trim()),
            child: const Text('Save'),
          ),
        ],
      ),
    );
    await Future<void>.delayed(const Duration(milliseconds: 250));
    controller.dispose();
    if (value != null && value.isNotEmpty && mounted) {
      await _update(name: value);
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
              tooltip: 'Edit profile',
              onPressed: _busy ? null : _edit,
              icon: const Icon(StitchIcons.edit_outlined, size: 20),
            ),
        ],
      ),
      body: ListView(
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
                                    Icons.verified_rounded,
                                    size: 18,
                                    color: AppColors.amber,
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
                                      'VERIFIED',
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
                        Container(
                          width: 1,
                          height: 28,
                          color: Colors.white.withValues(alpha: 0.16),
                        ),
                        _statMetric(
                          context,
                          label: AppLanguage.text(context, 'Troupes'),
                          value: '${user.followedTroupesCount}',
                          icon: Icons.theater_comedy_rounded,
                          accent: Colors.white,
                          onTap: _followedTroupes,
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
                subtitle: 'Deep midnight theme (#121212) for comfortable reading',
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
              _navRow(
                context,
                icon: StitchIcons.theater_comedy,
                iconBg: AppColors.amber.withValues(alpha: 0.14),
                iconFg: isDark ? AppColors.amber : AppColors.brown,
                title: AppLanguage.text(context, 'My Followed Team/Group'),
                subtitle: 'Jatra & cultural teams you follow',
                trailingText: user == null
                    ? null
                    : '${user.followedTroupesCount}',
                onTap: user == null
                    ? () => context.push('/login')
                    : _followedTroupes,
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
                title: AppLanguage.text(context, '24×7 Help & WhatsApp Support'),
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
  }) =>
      Container(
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
}
