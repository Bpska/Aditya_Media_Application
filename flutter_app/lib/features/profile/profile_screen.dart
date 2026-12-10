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
      // The bundled contacts remain available offline.
    }
    if (!mounted) return;
    try {
      if (whatsapp.isNotEmpty &&
          await launchUrl(
            Uri.https('wa.me', '/$whatsapp'),
            mode: LaunchMode.externalApplication,
          )) {
        return;
      }
      if (await launchUrl(Uri(scheme: 'mailto', path: email))) return;
    } catch (_) {
      // Show a readable contact when no app handles the link.
    }
    if (mounted) {
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text('Support: $email')));
    }
  }

  Future<void> _language(String code) async {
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
            onPressed: () => Navigator.pop(c, '__delete_account__'),
            child: const Text(
              'Delete account',
              style: TextStyle(color: AppColors.error),
            ),
          ),
          TextButton(
            onPressed: () => Navigator.pop(c),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(c, controller.text.trim()),
            child: const Text('Save'),
          ),
        ],
      ),
    );
    // The dialog route animates out while its field still references the controller.
    await Future<void>.delayed(const Duration(milliseconds: 250));
    controller.dispose();
    if (value == '__delete_account__' && mounted) {
      await _delete();
      return;
    }
    if (value != null && value.isNotEmpty && mounted) {
      await _update(name: value);
    }
  }

  Future<void> _delete() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('Delete account?'),
        content: const Text('This permanently deletes your account and data.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(c, false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(c, true),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (confirmed != true) return;
    try {
      await ref.read(userRepositoryProvider).deleteAccount();
      await ref.read(authControllerProvider.notifier).logout();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authControllerProvider);
    final user = auth.user;
    final t = Theme.of(context).textTheme;
    final lang = ref.watch(languageProvider);
    final dark = user?.darkThemeEnabled ?? ref.watch(guestThemeProvider);
    const rowBorder = Divider(height: 1, color: AppColors.outline);
    return Scaffold(
      appBar: DesignHeader(
        'Profile & Settings',
        actions: [
          IconButton(
            tooltip: 'Edit profile',
            onPressed: user == null || _busy ? null : _edit,
            icon: const Icon(StitchIcons.edit_outlined, size: 20),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 48),
        children: [
          DesignCard(
            color: AppColors.brown,
            child: Row(
              children: [
                Container(
                  width: 64,
                  height: 64,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    border: Border.all(color: AppColors.amber, width: 2),
                  ),
                  child: CircleAvatar(
                    backgroundColor: AppColors.brown,
                    backgroundImage: user?.avatarUrl == null
                        ? null
                        : NetworkImage(user!.avatarUrl!),
                    child: user?.avatarUrl == null
                        ? Text(
                            user?.name?.isNotEmpty == true
                                ? user!.name![0].toUpperCase()
                                : 'A',
                            style: t.headlineSmall?.copyWith(
                              color: AppColors.amber,
                            ),
                          )
                        : null,
                  ),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        user?.name ?? (auth.isGuest ? 'Guest' : 'Aditya Media'),
                        style: t.headlineSmall?.copyWith(color: Colors.white),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        user == null
                            ? 'Sign in to personalise your profile'
                            : '${user.phone}${user.district == null ? '' : ' · ${user.district}, Odisha'}',
                        style: t.bodySmall?.copyWith(
                          color: Colors.white.withValues(alpha: .85),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          if (user == null) ...[
            const SizedBox(height: 16),
            DesignButton('Sign In', onPressed: () => context.go('/login')),
          ],
          const SizedBox(height: 24),
          _heading('PREFERENCES'),
          const SizedBox(height: 8),
          DesignCard(
            padding: EdgeInsets.zero,
            child: Column(
              children: [
                _row(
                  StitchIcons.auto_awesome,
                  'My Rasi',
                  iconColor: AppColors.amber,
                  value: user?.myRasi == null
                      ? 'Choose sign'
                      : '${user!.myRasi} (${RasiCatalog.byKey(user.myRasi!).english})',
                  onTap: () => context.push('/astrology'),
                ),
                rowBorder,
                _row(
                  StitchIcons.theater_comedy,
                  'Followed Troupes',
                  value: user == null ? null : '${user.followedTroupesCount}',
                  onTap: user == null
                      ? () => context.push('/login')
                      : _followedTroupes,
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),
          _heading('APP SETTINGS'),
          const SizedBox(height: 8),
          DesignCard(
            padding: EdgeInsets.zero,
            child: Column(
              children: [
                Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 12,
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        AppLanguage.text(context, 'Language'),
                        style: t.titleMedium,
                      ),
                      const SizedBox(height: 8),
                      Container(
                        padding: const EdgeInsets.all(4),
                        decoration: BoxDecoration(
                          color: Theme.of(context)
                              .colorScheme
                              .surfaceContainerHighest,
                          borderRadius: BorderRadius.circular(99),
                        ),
                        child: Row(
                          children: [
                            for (int i = 0; i < 3; i++) ...[
                              if (i > 0) const SizedBox(width: 4),
                              Expanded(
                                child: InkWell(
                                  borderRadius: BorderRadius.circular(99),
                                  onTap: _busy
                                      ? null
                                      : () => _language(['od', 'en', 'hi'][i]),
                                  child: Container(
                                    padding: const EdgeInsets.symmetric(
                                      vertical: 6,
                                    ),
                                    decoration: BoxDecoration(
                                      color: lang == ['od', 'en', 'hi'][i]
                                          ? AppColors.amber
                                          : null,
                                      borderRadius: BorderRadius.circular(99),
                                    ),
                                    child: Text(
                                      ['Odia', 'English', 'Hindi'][i],
                                      style: t.labelSmall?.copyWith(
                                        color: lang == ['od', 'en', 'hi'][i]
                                            ? AppColors.ink
                                            : null,
                                      ),
                                      textAlign: TextAlign.center,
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
                rowBorder,
                SwitchListTile(
                  title: Text(
                    AppLanguage.text(context, 'Dark Mode'),
                    style: t.titleMedium,
                  ),
                  value: dark == true,
                  onChanged: _busy ? null : (value) => _update(dark: value),
                ),
                rowBorder,
                Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 12,
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              AppLanguage.text(context, 'Night Mode Reminder'),
                              style: t.titleMedium,
                            ),
                            Text(
                              'Pause push alerts from 10:30 PM to 7 AM IST',
                              style: t.bodySmall,
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 8),
                      Semantics(
                        toggled: user?.nightModeEnabled ?? false,
                        button: true,
                        label: 'Toggle night mode reminder',
                        child: InkWell(
                          onTap: user == null || _busy
                              ? null
                              : () => _update(night: !user.nightModeEnabled),
                          child: AnimatedContainer(
                            duration: const Duration(milliseconds: 120),
                            width: 44,
                            height: 24,
                            padding: const EdgeInsets.all(2),
                            alignment: user?.nightModeEnabled == true
                                ? Alignment.centerRight
                                : Alignment.centerLeft,
                            decoration: BoxDecoration(
                              color: user?.nightModeEnabled == true
                                  ? AppColors.amber
                                  : AppColors.n300,
                              borderRadius: BorderRadius.circular(99),
                            ),
                            child: Container(
                              width: 20,
                              height: 20,
                              decoration: const BoxDecoration(
                                shape: BoxShape.circle,
                                color: AppColors.n50,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                rowBorder,
                _row(
                  null,
                  'Notification Preferences',
                  onTap: user == null
                      ? () => context.push('/login')
                      : () => showModalBottomSheet(
                          context: context,
                          showDragHandle: true,
                          builder: (c) => SafeArea(
                            child: Padding(
                              padding: const EdgeInsets.all(24),
                              child: SwitchListTile(
                                title: const Text('Enable Notifications'),
                                value: user.notificationsEnabled,
                                onChanged: (v) {
                                  Navigator.pop(c);
                                  _update(notifications: v);
                                },
                              ),
                            ),
                          ),
                        ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),
          _heading('SUPPORT & LEGAL'),
          const SizedBox(height: 8),
          DesignCard(
            padding: EdgeInsets.zero,
            child: Column(
              children: [
                _row(
                  StitchIcons.support_agent,
                  'WhatsApp Support',
                  iconColor: AppColors.success,
                  onTap: _support,
                ),
                rowBorder,
                _row(
                  StitchIcons.policy,
                  'Privacy & Terms',
                  iconColor: AppColors.brown,
                  subtitle: 'DPDP Act Compliant',
                  onTap: () => context.push('/legal'),
                ),
              ],
            ),
          ),
          const SizedBox(height: 32),
          OutlinedButton.icon(
            style: OutlinedButton.styleFrom(
              minimumSize: const Size(0, 36),
              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 8),
              backgroundColor: AppColors.card,
              foregroundColor: AppColors.crimson,
              side: const BorderSide(color: AppColors.outline),
              shape: const StadiumBorder(),
              textStyle: t.labelLarge,
            ),
            onPressed: () => ref.read(authControllerProvider.notifier).logout(),
            icon: const Icon(StitchIcons.logout, size: 18),
            label: Text(user == null ? 'Exit Guest Mode' : 'Sign Out'),
          ),
          const SizedBox(height: 8),
          Center(child: Text('Aditya Media · v0.1.0', style: t.bodySmall)),
        ],
      ),
    );
  }

  Widget _heading(String title) => Padding(
    padding: const EdgeInsets.symmetric(horizontal: 4),
    child: Text(
      title,
      style: Theme.of(context).textTheme.labelSmall
          ?.copyWith(color: AppColors.muted),
    ),
  );
  Widget _row(
    IconData? icon,
    String title, {
    String? value,
    String? subtitle,
    VoidCallback? onTap,
    Color iconColor = AppColors.crimson,
  }) => InkWell(
    onTap: onTap,
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      child: Row(
        children: [
          if (icon != null) ...[
            Icon(icon, color: iconColor, size: 20),
            const SizedBox(width: 12),
          ],
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  AppLanguage.text(context, title),
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                if (subtitle != null)
                  Text(subtitle, style: Theme.of(context).textTheme.bodySmall),
              ],
            ),
          ),
          if (value != null) ...[
            Text(value, style: Theme.of(context).textTheme.bodySmall),
            const SizedBox(width: 4),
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
