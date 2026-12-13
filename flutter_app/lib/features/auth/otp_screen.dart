import 'dart:async';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/config/app_language.dart';
import '../../core/theme/app_colors.dart';
import '../../data/models/user_model.dart';
import '../../providers/app_providers.dart';
import '../../providers/auth_controller.dart';
import '../../widgets/design_widgets.dart';

const _resendSeconds = 45;

/// Post-OTP Profile Setup & Manual OTP Fallback screen.
/// New users complete ONLY: Name, Email Address, Password, and Gender (Male/Female).
class OtpScreen extends ConsumerStatefulWidget {
  const OtpScreen({
    super.key,
    required this.phone,
    this.otpLength = 6,
    this.initialUser,
  });

  final String phone;
  final int otpLength;
  final UserModel? initialUser;

  @override
  ConsumerState<OtpScreen> createState() => _OtpScreenState();
}

class _OtpScreenState extends ConsumerState<OtpScreen> {
  final _otpCtrl = TextEditingController();
  final _otpFocus = FocusNode();
  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _passCtrl = TextEditingController();

  String? _gender; // 'male' | 'female'
  bool _loading = false;
  bool _resending = false;
  bool _obscurePass = true;
  UserModel? _verifiedUser;
  String? _error;
  int _secondsLeft = _resendSeconds;
  late int _otpLength;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _otpLength = widget.otpLength.clamp(4, 6);
    _verifiedUser = widget.initialUser;
    if (_verifiedUser != null) {
      _nameCtrl.text = _verifiedUser!.name ?? '';
      _emailCtrl.text = _verifiedUser!.email ?? '';
      _gender = _verifiedUser!.gender;
    } else {
      _startCountdown();
    }
  }

  void _startCountdown() {
    _timer?.cancel();
    setState(() => _secondsLeft = _resendSeconds);
    _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (!mounted) return;
      if (_secondsLeft <= 1) {
        timer.cancel();
        setState(() => _secondsLeft = 0);
      } else {
        setState(() => _secondsLeft -= 1);
      }
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _otpCtrl.dispose();
    _otpFocus.dispose();
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _passCtrl.dispose();
    super.dispose();
  }

  Future<void> _resend() async {
    setState(() => _resending = true);
    try {
      final result = await ref
          .read(authRepositoryProvider)
          .requestOtp(widget.phone);
      if (!mounted) return;
      setState(() => _otpLength = result.otpLength);
      _startCountdown();
      if (result.devCode != null) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Dev OTP: ${result.devCode}')),
        );
      }
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _resending = false);
    }
  }

  Future<void> _verify() async {
    final code = _otpCtrl.text.trim();
    if (code.length < _otpLength) {
      setState(() => _error = 'Enter the $_otpLength-digit OTP');
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final user = await ref
          .read(authRepositoryProvider)
          .verifyOtp(widget.phone, code);
      if (!mounted) return;
      final needsProfile =
          (user.name == null || user.name!.trim().isEmpty) ||
          (user.email == null || user.email!.trim().isEmpty) ||
          (user.gender == null || user.gender!.trim().isEmpty);
      if (!needsProfile) {
        ref.read(authControllerProvider.notifier).setAuthenticated(user);
        return;
      }
      _nameCtrl.text = user.name ?? '';
      _emailCtrl.text = user.email ?? '';
      setState(() {
        _gender = user.gender;
        _verifiedUser = user;
      });
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _saveProfile() async {
    if (_verifiedUser == null) return;
    final name = _nameCtrl.text.trim();
    final email = _emailCtrl.text.trim();
    final password = _passCtrl.text;
    if (name.isEmpty) {
      setState(() => _error = 'Enter your full name');
      return;
    }
    if (email.isEmpty || !email.contains('@')) {
      setState(() => _error = 'Enter a valid email address');
      return;
    }
    if (password.length < 6) {
      setState(() => _error = 'Enter a password (min 6 characters)');
      return;
    }
    if (_gender == null) {
      setState(() => _error = 'Select your gender (Male or Female)');
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final updated = await ref.read(userRepositoryProvider).updatePreferences(
        name: name,
        email: email,
        password: password,
        gender: _gender,
      );
      ref.read(authControllerProvider.notifier).setAuthenticated(updated);
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: SizedBox(
          width: double.infinity,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 20,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.center,
                  children: [
                    Container(
                      width: 84,
                      height: 84,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: Colors.white,
                        boxShadow: [
                          BoxShadow(
                            color: AppColors.amber.withValues(alpha: 0.25),
                            blurRadius: 20,
                            offset: const Offset(0, 6),
                          ),
                        ],
                      ),
                      child: ClipOval(
                        child: Image.asset(
                          'assets/design/brand_logo.jpeg',
                          fit: BoxFit.cover,
                        ),
                      ),
                    ),
                    const SizedBox(height: 10),
                    Text.rich(
                      const TextSpan(
                        children: [
                          TextSpan(
                            text: 'Aditya ',
                            style: TextStyle(color: AppColors.brown),
                          ),
                          TextSpan(
                            text: 'Media',
                            style: TextStyle(color: AppColors.amber),
                          ),
                        ],
                      ),
                      style: t.headlineSmall?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ],
                ),
              ),
              Expanded(
                child: Container(
                  width: double.infinity,
                  clipBehavior: Clip.antiAlias,
                  decoration: const BoxDecoration(
                    color: AppColors.n50,
                    borderRadius: BorderRadius.vertical(
                      top: Radius.circular(28),
                    ),
                  ),
                  child: LayoutBuilder(
                    builder: (c, constraints) => SingleChildScrollView(
                      padding: const EdgeInsets.fromLTRB(20, 24, 20, 20),
                      child: ConstrainedBox(
                        constraints: BoxConstraints(
                          minHeight: constraints.maxHeight - 44,
                        ),
                        child: IntrinsicHeight(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: _verifiedUser != null
                                ? [
                                    Text(
                                      AppLanguage.text(
                                        context,
                                        'Complete your profile',
                                      ),
                                      style: t.headlineMedium?.copyWith(
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                    const SizedBox(height: 4),
                                    Text(
                                      'Verified ${widget.phone}. Enter your details to continue.',
                                      style: t.bodyMedium?.copyWith(
                                        color: AppColors.muted,
                                      ),
                                    ),
                                    const SizedBox(height: 20),
                                    TextField(
                                      controller: _nameCtrl,
                                      textInputAction: TextInputAction.next,
                                      decoration: InputDecoration(
                                        labelText: AppLanguage.text(
                                          context,
                                          'Full Name',
                                        ),
                                        prefixIcon: const Icon(
                                          Icons.person_outline,
                                        ),
                                      ),
                                    ),
                                    const SizedBox(height: 14),
                                    TextField(
                                      controller: _emailCtrl,
                                      keyboardType: TextInputType.emailAddress,
                                      textInputAction: TextInputAction.next,
                                      decoration: InputDecoration(
                                        labelText: AppLanguage.text(
                                          context,
                                          'Email Address',
                                        ),
                                        prefixIcon: const Icon(
                                          Icons.email_outlined,
                                        ),
                                      ),
                                    ),
                                    const SizedBox(height: 14),
                                    TextField(
                                      controller: _passCtrl,
                                      obscureText: _obscurePass,
                                      decoration: InputDecoration(
                                        labelText: AppLanguage.text(
                                          context,
                                          'Password',
                                        ),
                                        prefixIcon: const Icon(
                                          Icons.lock_outline,
                                        ),
                                        suffixIcon: IconButton(
                                          onPressed: () => setState(
                                            () => _obscurePass = !_obscurePass,
                                          ),
                                          icon: Icon(
                                            _obscurePass
                                                ? Icons.visibility_outlined
                                                : Icons.visibility_off_outlined,
                                          ),
                                        ),
                                      ),
                                    ),
                                    const SizedBox(height: 16),
                                    Text(
                                      AppLanguage.text(context, 'Gender'),
                                      style: t.labelLarge?.copyWith(
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                    const SizedBox(height: 8),
                                    Row(
                                      children: [
                                        for (final opt in const [
                                          ('male', 'Male', Icons.male_rounded),
                                          (
                                            'female',
                                            'Female',
                                            Icons.female_rounded,
                                          ),
                                        ]) ...[
                                          if (opt.$1 == 'female')
                                            const SizedBox(width: 12),
                                          Expanded(
                                            child: InkWell(
                                              borderRadius:
                                                  BorderRadius.circular(14),
                                              onTap: () => setState(
                                                () => _gender = opt.$1,
                                              ),
                                              child: AnimatedContainer(
                                                duration: const Duration(
                                                  milliseconds: 160,
                                                ),
                                                padding:
                                                    const EdgeInsets.symmetric(
                                                      vertical: 12,
                                                    ),
                                                decoration: BoxDecoration(
                                                  color: _gender == opt.$1
                                                      ? AppColors.brown
                                                      : Colors.white,
                                                  borderRadius:
                                                      BorderRadius.circular(14),
                                                  border: Border.all(
                                                    color: _gender == opt.$1
                                                        ? AppColors.brown
                                                        : AppColors.outline,
                                                  ),
                                                ),
                                                child: Row(
                                                  mainAxisAlignment:
                                                      MainAxisAlignment.center,
                                                  children: [
                                                    Icon(
                                                      opt.$3,
                                                      size: 20,
                                                      color: _gender == opt.$1
                                                          ? Colors.white
                                                          : AppColors.brown,
                                                    ),
                                                    const SizedBox(width: 6),
                                                    Text(
                                                      AppLanguage.text(
                                                        context,
                                                        opt.$2,
                                                      ),
                                                      style: t.labelLarge
                                                          ?.copyWith(
                                                            color:
                                                                _gender ==
                                                                    opt.$1
                                                                ? Colors.white
                                                                : AppColors.ink,
                                                            fontWeight:
                                                                FontWeight.w600,
                                                          ),
                                                    ),
                                                  ],
                                                ),
                                              ),
                                            ),
                                          ),
                                        ],
                                      ],
                                    ),
                                    if (_error != null) ...[
                                      const SizedBox(height: 12),
                                      Text(
                                        _error!,
                                        style: t.bodySmall?.copyWith(
                                          color: AppColors.error,
                                        ),
                                      ),
                                    ],
                                    const SizedBox(height: 24),
                                    DesignButton(
                                      _loading
                                          ? 'Saving…'
                                          : 'Continue to Aditya Media',
                                      icon: Icons.chevron_right_rounded,
                                      height: 50,
                                      onPressed: _loading ? null : _saveProfile,
                                    ),
                                  ]
                                : [
                                    Text(
                                      'Verify OTP',
                                      style: t.headlineMedium,
                                    ),
                                    const SizedBox(height: 4),
                                    Text(
                                      'Enter the $_otpLength-digit code sent to ${widget.phone}',
                                      style: t.bodyMedium?.copyWith(
                                        color: AppColors.muted,
                                      ),
                                    ),
                                    const SizedBox(height: 24),
                                    _OtpBoxes(
                                      controller: _otpCtrl,
                                      focusNode: _otpFocus,
                                      length: _otpLength,
                                      onChanged: (_) =>
                                          setState(() => _error = null),
                                      onCompleted: (_) => _verify(),
                                    ),
                                    if (_error != null) ...[
                                      const SizedBox(height: 12),
                                      Text(
                                        _error!,
                                        style: t.bodySmall?.copyWith(
                                          color: AppColors.error,
                                        ),
                                      ),
                                    ],
                                    const SizedBox(height: 16),
                                    DesignCard(
                                      color: AppColors.card,
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 12,
                                        vertical: 8,
                                      ),
                                      child: Row(
                                        mainAxisAlignment:
                                            MainAxisAlignment.spaceBetween,
                                        children: [
                                          Text(
                                            _secondsLeft > 0
                                                ? 'Resend in ${_secondsLeft}s'
                                                : 'Did not receive OTP?',
                                            style: t.bodySmall,
                                          ),
                                          TextButton(
                                            onPressed:
                                                (_secondsLeft > 0 || _resending)
                                                ? null
                                                : _resend,
                                            child: Text(
                                              _resending
                                                  ? 'Sending…'
                                                  : 'Resend OTP',
                                              style: t.labelSmall?.copyWith(
                                                color: AppColors.crimson,
                                              ),
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                    const SizedBox(height: 24),
                                    DesignButton(
                                      _loading
                                          ? 'Verifying…'
                                          : 'Verify & Continue',
                                      icon: Icons.chevron_right_rounded,
                                      height: 50,
                                      onPressed: _loading ? null : _verify,
                                    ),
                                    const Spacer(),
                                    const SizedBox(height: 24),
                                    Wrap(
                                      alignment: WrapAlignment.center,
                                      crossAxisAlignment:
                                          WrapCrossAlignment.center,
                                      spacing: 4,
                                      children: [
                                        TextButton(
                                          style: TextButton.styleFrom(
                                            padding: const EdgeInsets.symmetric(
                                              horizontal: 6,
                                            ),
                                            minimumSize: Size.zero,
                                            tapTargetSize:
                                                MaterialTapTargetSize.shrinkWrap,
                                          ),
                                          onPressed: () => context.push(
                                            '/legal?tab=privacy',
                                          ),
                                          child: Text(
                                            AppLanguage.text(
                                              context,
                                              'Privacy Policy',
                                            ),
                                            style: t.bodySmall?.copyWith(
                                              color: AppColors.brown,
                                              fontWeight: FontWeight.w600,
                                              decoration:
                                                  TextDecoration.underline,
                                            ),
                                          ),
                                        ),
                                        Text(
                                          '&',
                                          style: t.bodySmall?.copyWith(
                                            color: AppColors.muted,
                                          ),
                                        ),
                                        TextButton(
                                          style: TextButton.styleFrom(
                                            padding: const EdgeInsets.symmetric(
                                              horizontal: 6,
                                            ),
                                            minimumSize: Size.zero,
                                            tapTargetSize:
                                                MaterialTapTargetSize.shrinkWrap,
                                          ),
                                          onPressed: () =>
                                              context.push('/legal?tab=terms'),
                                          child: Text(
                                            AppLanguage.text(
                                              context,
                                              'Terms & Conditions',
                                            ),
                                            style: t.bodySmall?.copyWith(
                                              color: AppColors.brown,
                                              fontWeight: FontWeight.w600,
                                              decoration:
                                                  TextDecoration.underline,
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _OtpBoxes extends StatelessWidget {
  const _OtpBoxes({
    required this.controller,
    required this.focusNode,
    required this.length,
    required this.onChanged,
    required this.onCompleted,
  });
  final TextEditingController controller;
  final FocusNode focusNode;
  final int length;
  final ValueChanged<String> onChanged, onCompleted;
  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (c, constraints) => GestureDetector(
      onTap: focusNode.requestFocus,
      child: SizedBox(
        height: 48,
        child: Stack(
          children: [
            AnimatedBuilder(
              animation: Listenable.merge([controller, focusNode]),
              builder: (c, _) => Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  for (int i = 0; i < length; i++)
                    Container(
                      width: (constraints.maxWidth - (length - 1) * 8) / length,
                      height: 48,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: i == controller.text.length && focusNode.hasFocus
                            ? AppColors.n50
                            : AppColors.card,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(
                          color:
                              i == controller.text.length && focusNode.hasFocus
                                  ? AppColors.amber
                                  : AppColors.outline,
                          width:
                              i == controller.text.length && focusNode.hasFocus
                                  ? 2
                                  : 1,
                        ),
                      ),
                      child: Text(
                        i < controller.text.length ? controller.text[i] : '',
                        style: Theme.of(c).textTheme.headlineSmall,
                      ),
                    ),
                ],
              ),
            ),
            Positioned.fill(
              child: Opacity(
                opacity: 0,
                child: TextField(
                  controller: controller,
                  focusNode: focusNode,
                  autofocus: true,
                  keyboardType: TextInputType.number,
                  inputFormatters: [
                    FilteringTextInputFormatter.digitsOnly,
                    LengthLimitingTextInputFormatter(length),
                  ],
                  onChanged: (v) {
                    onChanged(v);
                    if (v.length == length) onCompleted(v);
                  },
                  decoration: const InputDecoration(
                    labelText: 'Verification code',
                    counterText: '',
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    ),
  );
}
