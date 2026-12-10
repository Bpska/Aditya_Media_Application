import 'package:go_router/go_router.dart';

import '../../widgets/design_widgets.dart';

import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../providers/app_providers.dart';
import '../../providers/auth_controller.dart';
import '../../data/models/user_model.dart';
import '../../core/theme/app_colors.dart';

const _otpLength = 6;
const _resendSeconds = 45;

/// OTP step of Login/Welcome — spec section 3: 6-box OTP input, 45s resend
/// countdown with "ପୁନଃ ପଠାନ୍ତୁ" link, amber Verify button.
class OtpScreen extends ConsumerStatefulWidget {
  const OtpScreen({super.key, required this.phone});
  final String phone;
  @override
  ConsumerState<OtpScreen> createState() => _OtpScreenState();
}

class _OtpScreenState extends ConsumerState<OtpScreen> {
  final _controller = TextEditingController(text: '123456');
  final _focusNode = FocusNode();
  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _passCtrl = TextEditingController();
  bool _loading = false;
  bool _resending = false;
  bool _obscurePass = true;
  UserModel? _verifiedUser;
  String? _error;
  int _secondsLeft = _resendSeconds;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _startCountdown();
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
    _controller.dispose();
    _focusNode.dispose();
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _passCtrl.dispose();
    super.dispose();
  }

  Future<void> _resend() async {
    setState(() => _resending = true);
    try {
      await ref.read(authRepositoryProvider).requestOtp(widget.phone);
      if (!mounted) return;
      _startCountdown();
    } catch (e) {
      if (!mounted) return;
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _resending = false);
    }
  }

  Future<void> _verify() async {
    final code = _controller.text.trim();
    if (code.length < _otpLength) {
      setState(() => _error = 'Enter the 6-digit OTP');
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
      _nameCtrl.text = user.name ?? '';
      _emailCtrl.text = user.email ?? '';
      setState(() => _verifiedUser = user);
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _saveProfile() async {
    final verified = _verifiedUser;
    if (verified == null) return;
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
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final updated = await ref.read(userRepositoryProvider).updatePreferences(
        name: name,
        email: email,
        password: password,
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
      backgroundColor: AppColors.brownDeep,
      body: SafeArea(
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 24),
              child: Column(
                children: [
                  Container(
                    width: 64,
                    height: 64,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: AppColors.brown,
                      border: Border.all(color: AppColors.amber, width: 2),
                    ),
                    child: const DesignImage(
                      'otp_login_welcome',
                      0,
                      radius: 99,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Aditya Media',
                    style: t.headlineSmall?.copyWith(color: AppColors.amber),
                  ),
                ],
              ),
            ),
            Expanded(
              child: Container(
                width: double.infinity,
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(
                  color: Theme.of(context).scaffoldBackgroundColor,
                  borderRadius: const BorderRadius.vertical(
                    top: Radius.circular(24),
                  ),
                ),
                child: LayoutBuilder(
                  builder: (c, constraints) => SingleChildScrollView(
                    padding: const EdgeInsets.fromLTRB(16, 24, 16, 16),
                    child: ConstrainedBox(
                      constraints: BoxConstraints(
                        minHeight: constraints.maxHeight - 40,
                      ),
                      child: IntrinsicHeight(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: _verifiedUser != null
                              ? [
                                  Text(
                                    'Complete your profile',
                                    style: t.headlineMedium,
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    'Verified ${widget.phone}. Add your name, email & password.',
                                    style: t.bodyMedium?.copyWith(
                                      color: AppColors.muted,
                                    ),
                                  ),
                                  const SizedBox(height: 20),
                                  TextField(
                                    controller: _nameCtrl,
                                    textInputAction: TextInputAction.next,
                                    decoration: const InputDecoration(
                                      labelText: 'Full Name',
                                      prefixIcon: Icon(Icons.person_outline),
                                    ),
                                  ),
                                  const SizedBox(height: 14),
                                  TextField(
                                    controller: _emailCtrl,
                                    keyboardType: TextInputType.emailAddress,
                                    textInputAction: TextInputAction.next,
                                    decoration: const InputDecoration(
                                      labelText: 'Email Address',
                                      prefixIcon: Icon(Icons.email_outlined),
                                    ),
                                  ),
                                  const SizedBox(height: 14),
                                  TextField(
                                    controller: _passCtrl,
                                    obscureText: _obscurePass,
                                    decoration: InputDecoration(
                                      labelText: 'Password',
                                      prefixIcon: const Icon(Icons.lock_outline),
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
                                  if (_error != null) ...[
                                    const SizedBox(height: 10),
                                    Text(
                                      _error!,
                                      style: t.bodySmall?.copyWith(
                                        color: AppColors.error,
                                      ),
                                    ),
                                  ],
                                  const SizedBox(height: 24),
                                  DesignButton(
                                    _loading ? 'Saving…' : 'Save & Continue',
                                    onPressed: _loading ? null : _saveProfile,
                                  ),
                                  const SizedBox(height: 12),
                                  Center(
                                    child: TextButton(
                                      onPressed: _loading
                                          ? null
                                          : () => ref
                                                .read(
                                                  authControllerProvider
                                                      .notifier,
                                                )
                                                .setAuthenticated(
                                                  _verifiedUser!,
                                                ),
                                      child: Text(
                                        'Skip for now',
                                        style: t.labelLarge?.copyWith(
                                          color: AppColors.muted,
                                        ),
                                      ),
                                    ),
                                  ),
                                ]
                              : [
                            Text('Verify your number', style: t.headlineMedium),
                            const SizedBox(height: 4),
                            Wrap(
                              spacing: 8,
                              crossAxisAlignment: WrapCrossAlignment.center,
                              children: [
                                Text(
                                  'Code sent to ${widget.phone} (Default OTP: 123456)',
                                  style: t.bodyMedium?.copyWith(
                                    color: AppColors.muted,
                                  ),
                                ),
                                InkWell(
                                  onTap: () => context.pop(),
                                  child: Text(
                                    'Change',
                                    style: t.labelSmall?.copyWith(
                                      color: AppColors.crimson,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 24),
                            SizedBox(
                              height: 48,
                              child: _OtpBoxes(
                                controller: _controller,
                                focusNode: _focusNode,
                                length: _otpLength,
                                onChanged: (_) => setState(() {}),
                                onCompleted: (_) => _verify(),
                              ),
                            ),
                            const SizedBox(height: 8),
                            if (_error != null) ...[
                              Text(
                                _error!,
                                style: t.bodySmall?.copyWith(
                                  color: AppColors.error,
                                ),
                              ),
                              const SizedBox(height: 8),
                            ],
                            Padding(
                              padding: const EdgeInsets.only(top: 4),
                              child: Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Text(
                                    _secondsLeft > 0
                                        ? 'Resend code in 00:${_secondsLeft.toString().padLeft(2, '0')}'
                                        : 'Resend verification code',
                                    style: t.bodySmall,
                                  ),
                                  InkWell(
                                    onTap: _secondsLeft > 0 || _resending
                                        ? null
                                        : _resend,
                                    child: Text(
                                      _resending ? 'Sending…' : 'Resend OTP',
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
                              _loading ? 'Verifying…' : 'Verify & Continue',
                              onPressed: _loading ? null : _verify,
                            ),
                            const SizedBox(height: 12),
                            Center(
                              child: InkWell(
                                onTap: () {
                                  ref
                                      .read(authControllerProvider.notifier)
                                      .continueAsGuest();
                                  context.go('/home');
                                },
                                child: Text(
                                  'Continue as Guest',
                                  style: t.labelLarge?.copyWith(
                                    color: AppColors.muted,
                                  ),
                                ),
                              ),
                            ),
                            const Spacer(),
                            const SizedBox(height: 24),
                            InkWell(
                              onTap: () => context.push('/legal'),
                              child: Text(
                                'Protected under DPDP Privacy Policy & Terms.',
                                style: t.bodySmall,
                                textAlign: TextAlign.center,
                              ),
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
    );
  }
}

/// 6-box OTP entry: a transparent TextField drives invisible input while
/// 6 bordered boxes render the current digits — single reusable control.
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
                        borderRadius: BorderRadius.circular(16),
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
                  autofillHints: const [AutofillHints.oneTimeCode],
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
