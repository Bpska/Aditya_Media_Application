import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/config/app_language.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_spacing.dart';
import '../../providers/app_providers.dart';
import '../../providers/auth_controller.dart';
import '../../widgets/design_widgets.dart';

class EditProfileScreen extends ConsumerStatefulWidget {
  const EditProfileScreen({super.key});

  @override
  ConsumerState<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends ConsumerState<EditProfileScreen> {
  final _name = TextEditingController();
  final _email = TextEditingController();
  String? _gender;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    final user = ref.read(authControllerProvider).user;
    _name.text = user?.name ?? '';
    _email.text = user?.email ?? '';
    _gender = user?.gender;
  }

  @override
  void dispose() {
    _name.dispose();
    _email.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    final name = _name.text.trim();
    final email = _email.text.trim();
    if (name.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(AppLanguage.text(context, 'Required'))),
      );
      return;
    }
    if (email.isNotEmpty &&
        !RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(email)) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Enter a valid email address')),
      );
      return;
    }

    setState(() => _saving = true);
    try {
      await ref
          .read(authControllerProvider.notifier)
          .updatePreferences(
            name: name,
            email: email.isEmpty ? null : email,
            gender: _gender,
          );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(AppLanguage.text(context, 'Profile updated'))),
      );
      if (context.canPop()) {
        context.pop();
      } else {
        context.go('/profile');
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  Future<void> _openPhoneChangeSheet() async {
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (sheetCtx) => _PhoneChangeSheet(
        onVerified: () async {
          await ref.read(authControllerProvider.notifier).refreshProfile();
          if (mounted) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Text(
                  AppLanguage.text(context, 'Mobile number updated'),
                ),
              ),
            );
          }
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(authControllerProvider).user;
    final t = Theme.of(context).textTheme;
    final initials = (user?.name?.isNotEmpty ?? false)
        ? user!.name!.characters.first.toUpperCase()
        : 'A';

    return Scaffold(
      appBar: DesignHeader(AppLanguage.text(context, 'Edit Profile')),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 112),
        children: [
          Center(
            child: CircleAvatar(
              radius: 36,
              backgroundColor: AppColors.brown,
              backgroundImage: user?.avatarUrl == null
                  ? null
                  : NetworkImage(user!.avatarUrl!),
              child: user?.avatarUrl == null
                  ? Text(
                      initials,
                      style: t.headlineSmall?.copyWith(
                        color: Colors.white,
                        fontWeight: FontWeight.w700,
                      ),
                    )
                  : null,
            ),
          ),
          const SizedBox(height: AppSpacing.xl),
          TextField(
            controller: _name,
            maxLength: 80,
            textCapitalization: TextCapitalization.words,
            decoration: InputDecoration(
              labelText: AppLanguage.text(context, 'Full Name'),
              prefixIcon: const Icon(Icons.person_outline_rounded),
            ),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _email,
            keyboardType: TextInputType.emailAddress,
            decoration: InputDecoration(
              labelText: AppLanguage.text(context, 'Email Address'),
              prefixIcon: const Icon(Icons.email_outlined),
            ),
          ),
          const SizedBox(height: 16),
          Text(
            AppLanguage.text(context, 'Gender'),
            style: t.labelLarge?.copyWith(fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 10,
            children: [
              ChoiceChip(
                label: Text(AppLanguage.text(context, 'Male')),
                selected: _gender == 'male',
                onSelected: (_) => setState(() => _gender = 'male'),
              ),
              ChoiceChip(
                label: Text(AppLanguage.text(context, 'Female')),
                selected: _gender == 'female',
                onSelected: (_) => setState(() => _gender = 'female'),
              ),
            ],
          ),
          const SizedBox(height: 20),
          DesignCard(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Icon(
                      Icons.phone_android_rounded,
                      color: AppColors.brown,
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            AppLanguage.text(context, 'Mobile Number'),
                            style: t.labelSmall?.copyWith(
                              color: AppColors.muted,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            user?.phone ?? '',
                            style: t.titleMedium?.copyWith(
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const Icon(
                      Icons.lock_outline_rounded,
                      size: 18,
                      color: AppColors.muted,
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: AppColors.amber.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Text(
                    'One Phone, One Account policy: Only one account is allowed per mobile number. Please call Customer Support for any mobile number or account update requests.',
                    style: t.bodySmall?.copyWith(
                      color: AppColors.brown,
                      height: 1.35,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),
          if (_saving) ...[
            const LinearProgressIndicator(),
            const SizedBox(height: 12),
          ],
          DesignButton(
            _saving ? 'Saving…' : AppLanguage.text(context, 'Save Changes'),
            onPressed: _saving ? null : _save,
          ),
        ],
      ),
    );
  }
}

class _PhoneChangeSheet extends ConsumerStatefulWidget {
  const _PhoneChangeSheet({required this.onVerified});
  final Future<void> Function() onVerified;

  @override
  ConsumerState<_PhoneChangeSheet> createState() => _PhoneChangeSheetState();
}

class _PhoneChangeSheetState extends ConsumerState<_PhoneChangeSheet> {
  final _phone = TextEditingController();
  final _otp = TextEditingController();
  bool _otpSent = false;
  int _otpLength = 6;
  bool _busy = false;
  String _formattedPhone = '';

  @override
  void dispose() {
    _phone.dispose();
    _otp.dispose();
    super.dispose();
  }

  Future<void> _sendOtp() async {
    final digits = _phone.text.replaceAll(RegExp(r'[^\d]'), '');
    if (digits.length != 10) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Enter a valid 10-digit mobile number')),
      );
      return;
    }
    final formatted = '+91$digits';
    setState(() => _busy = true);
    try {
      final data = await ref
          .read(userRepositoryProvider)
          .requestPhoneChange(formatted);
      if (!mounted) return;
      final len = (data['otpLength'] as int?) ?? 6;
      setState(() {
        _formattedPhone = formatted;
        _otpLength = len.clamp(4, 8);
        _otpSent = true;
      });
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _verifyOtp() async {
    final code = _otp.text.trim();
    if (code.length < 4) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(AppLanguage.text(context, 'Enter OTP'))),
      );
      return;
    }
    setState(() => _busy = true);
    try {
      await ref
          .read(userRepositoryProvider)
          .verifyPhoneChange(_formattedPhone, code);
      await widget.onVerified();
      if (mounted) Navigator.of(context).pop();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Padding(
      padding: EdgeInsets.fromLTRB(
        20,
        4,
        20,
        MediaQuery.of(context).viewInsets.bottom + 24,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            AppLanguage.text(context, 'Mobile Number'),
            style: t.titleLarge?.copyWith(fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _phone,
            enabled: !_otpSent && !_busy,
            keyboardType: TextInputType.phone,
            maxLength: 10,
            decoration: InputDecoration(
              labelText: AppLanguage.text(context, 'Mobile Number'),
              prefixText: '+91 ',
            ),
          ),
          if (_otpSent) ...[
            const SizedBox(height: 8),
            TextField(
              controller: _otp,
              enabled: !_busy,
              keyboardType: TextInputType.number,
              maxLength: _otpLength,
              decoration: InputDecoration(
                labelText: AppLanguage.text(context, 'Enter OTP'),
              ),
            ),
          ],
          const SizedBox(height: 16),
          if (_busy) ...[
            const LinearProgressIndicator(),
            const SizedBox(height: 12),
          ],
          DesignButton(
            _busy
                ? (_otpSent
                    ? AppLanguage.text(context, 'Verifying…')
                    : AppLanguage.text(context, 'Sending…'))
                : (_otpSent
                    ? AppLanguage.text(context, 'Verify')
                    : AppLanguage.text(context, 'Send OTP')),
            onPressed: _busy ? null : (_otpSent ? _verifyOtp : _sendOtp),
          ),
        ],
      ),
    );
  }
}
