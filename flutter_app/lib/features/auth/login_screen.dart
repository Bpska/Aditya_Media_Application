import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/config/app_language.dart';
import '../../core/theme/app_colors.dart';
import '../../providers/app_providers.dart';
import '../../providers/auth_controller.dart';
import '../../widgets/design_widgets.dart';

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});
  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _phoneCtrl = TextEditingController();
  final _phoneFocus = FocusNode();
  final _otpCtrl = TextEditingController();
  final _otpFocus = FocusNode();
  final _emailCtrl = TextEditingController();
  final _passCtrl = TextEditingController();

  bool _emailMode = true;
  bool _obscurePass = true;
  bool _loggingIn = false;
  bool _sendingOtp = false;
  bool _verifying = false;
  bool _otpSent = false;
  bool _dpdpConsent = false;
  int _otpLength = 6;
  int _secondsLeft = 0;
  Timer? _timer;
  String? _error;

  @override
  void dispose() {
    _timer?.cancel();
    _phoneCtrl.dispose();
    _phoneFocus.dispose();
    _otpCtrl.dispose();
    _otpFocus.dispose();
    _emailCtrl.dispose();
    _passCtrl.dispose();
    super.dispose();
  }

  void _startCountdown() {
    _timer?.cancel();
    setState(() => _secondsLeft = 60);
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

  String get _normalizedPhone {
    final raw = _phoneCtrl.text.trim();
    return raw.startsWith('+') ? raw : '+91$raw';
  }

  Future<void> _loginWithEmail() async {
    if (_loggingIn) return;
    final email = _emailCtrl.text.trim().toLowerCase();
    final password = _passCtrl.text;
    if (email.isEmpty ||
        !RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(email)) {
      setState(() => _error = 'Enter a valid email address');
      return;
    }
    if (password.length < 6) {
      setState(() => _error = 'Enter your password (min 6 characters)');
      return;
    }
    setState(() {
      _loggingIn = true;
      _error = null;
    });
    try {
      final user = await ref
          .read(authRepositoryProvider)
          .loginWithEmail(email, password);
      if (!mounted) return;
      ref.read(authControllerProvider.notifier).setAuthenticated(user);
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loggingIn = false);
    }
  }

  Future<void> _requestOtp() async {
    final raw = _phoneCtrl.text.trim();
    if (raw.length < 10) {
      setState(() => _error = 'Enter a valid mobile number');
      return;
    }
    if (!_dpdpConsent) {
      setState(
        () => _error =
            'Please accept the Privacy Policy & DPDP data consent to continue',
      );
      return;
    }
    setState(() {
      _sendingOtp = true;
      _error = null;
    });
    try {
      final result = await ref
          .read(authRepositoryProvider)
          .requestOtp(_normalizedPhone);
      if (!mounted) return;
      _otpCtrl.clear();
      setState(() {
        _otpSent = true;
        _otpLength = result.otpLength;
      });
      _startCountdown();
      _otpFocus.requestFocus();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            AppLanguage.text(context, 'OTP sent to your WhatsApp number'),
          ),
        ),
      );
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _sendingOtp = false);
    }
  }

  Future<void> _verifyOtp() async {
    if (_verifying) return;
    final code = _otpCtrl.text.trim();
    if (code.length < _otpLength) {
      setState(() => _error = 'Enter the $_otpLength-digit OTP');
      return;
    }
    setState(() {
      _verifying = true;
      _error = null;
    });
    try {
      final user = await ref
          .read(authRepositoryProvider)
          .verifyOtp(_normalizedPhone, code);
      if (!mounted) return;
      final needsProfile =
          (user.name == null || user.name!.trim().isEmpty) ||
          (user.email == null || user.email!.trim().isEmpty);
      if (!needsProfile) {
        ref.read(authControllerProvider.notifier).setAuthenticated(user);
        return;
      }
      context.push(
        '/otp',
        extra: {
          'phone': _normalizedPhone,
          'otpLength': _otpLength,
          'user': user,
        },
      );
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _verifying = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Scaffold(
      backgroundColor: Colors.white,
      body: Stack(
        children: [
          // Top background space glow
          Positioned(
            top: -80,
            left: -50,
            child: Container(
              width: 240,
              height: 240,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                gradient: RadialGradient(
                  colors: [
                    AppColors.amber.withValues(alpha: 0.22),
                    Colors.transparent,
                  ],
                ),
              ),
            ),
          ),
          Positioned(
            bottom: -90,
            right: -50,
            child: Container(
              width: 260,
              height: 260,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                gradient: RadialGradient(
                  colors: [
                    AppColors.brown.withValues(alpha: 0.14),
                    Colors.transparent,
                  ],
                ),
              ),
            ),
          ),
          SafeArea(
            child: Center(
              child: SingleChildScrollView(
                padding: const EdgeInsets.symmetric(
                  horizontal: 24,
                  vertical: 24,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const SizedBox(height: 12),
                    Center(
                      child: Container(
                        width: 108,
                        height: 108,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: Colors.white,
                          boxShadow: [
                            BoxShadow(
                              color: AppColors.amber.withValues(alpha: 0.26),
                              blurRadius: 24,
                              offset: const Offset(0, 8),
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
                    ),
                    const SizedBox(height: 18),
                    Text(
                      AppLanguage.text(context, 'Welcome to'),
                      textAlign: TextAlign.center,
                      style: t.titleMedium?.copyWith(
                        color: AppColors.brownDeep,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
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
                      textAlign: TextAlign.center,
                      style: t.headlineMedium?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      AppLanguage.text(
                        context,
                        _emailMode
                            ? 'Sign in directly with your email and password.'
                            : 'Enter your WhatsApp number to sign in.',
                      ),
                      textAlign: TextAlign.center,
                      style: t.bodyMedium?.copyWith(color: AppColors.muted),
                    ),
                    const SizedBox(height: 18),

                    // Segmented pill toggle: Email & Password | WhatsApp OTP
                    Container(
                      padding: const EdgeInsets.all(4),
                      decoration: BoxDecoration(
                        color: AppColors.n50,
                        borderRadius: BorderRadius.circular(999),
                        border: Border.all(color: AppColors.outline),
                      ),
                      child: Row(
                        children: [
                          Expanded(
                            child: GestureDetector(
                              onTap: () => setState(() {
                                _emailMode = true;
                                _error = null;
                              }),
                              child: AnimatedContainer(
                                duration: const Duration(milliseconds: 180),
                                padding: const EdgeInsets.symmetric(
                                  vertical: 10,
                                ),
                                decoration: BoxDecoration(
                                  color: _emailMode
                                      ? AppColors.brown
                                      : Colors.transparent,
                                  borderRadius: BorderRadius.circular(999),
                                ),
                                child: Text(
                                  AppLanguage.text(context, 'Email Login'),
                                  textAlign: TextAlign.center,
                                  style: t.labelMedium?.copyWith(
                                    color: _emailMode
                                        ? Colors.white
                                        : AppColors.muted,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                            ),
                          ),
                          Expanded(
                            child: GestureDetector(
                              onTap: () => setState(() {
                                _emailMode = false;
                                _error = null;
                              }),
                              child: AnimatedContainer(
                                duration: const Duration(milliseconds: 180),
                                padding: const EdgeInsets.symmetric(
                                  vertical: 10,
                                ),
                                decoration: BoxDecoration(
                                  color: !_emailMode
                                      ? AppColors.brown
                                      : Colors.transparent,
                                  borderRadius: BorderRadius.circular(999),
                                ),
                                child: Text(
                                  AppLanguage.text(context, 'WhatsApp OTP'),
                                  textAlign: TextAlign.center,
                                  style: t.labelMedium?.copyWith(
                                    color: !_emailMode
                                        ? Colors.white
                                        : AppColors.muted,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 18),

                    if (_emailMode) ...[
                      TextField(
                        controller: _emailCtrl,
                        keyboardType: TextInputType.emailAddress,
                        textInputAction: TextInputAction.next,
                        autofillHints: const [AutofillHints.email],
                        onChanged: (_) => setState(() => _error = null),
                        decoration: InputDecoration(
                          prefixIcon: const Icon(
                            Icons.mail_outline_rounded,
                            color: AppColors.brown,
                          ),
                          hintText: AppLanguage.text(context, 'Email address'),
                          filled: true,
                          fillColor: AppColors.n50,
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(999),
                            borderSide: const BorderSide(
                              color: AppColors.outline,
                            ),
                          ),
                          enabledBorder: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(999),
                            borderSide: const BorderSide(
                              color: AppColors.outline,
                            ),
                          ),
                          focusedBorder: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(999),
                            borderSide: const BorderSide(
                              color: AppColors.amber,
                              width: 1.8,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      TextField(
                        controller: _passCtrl,
                        obscureText: _obscurePass,
                        textInputAction: TextInputAction.done,
                        autofillHints: const [AutofillHints.password],
                        onChanged: (_) => setState(() => _error = null),
                        onSubmitted: (_) => _loginWithEmail(),
                        decoration: InputDecoration(
                          prefixIcon: const Icon(
                            Icons.lock_outline_rounded,
                            color: AppColors.brown,
                          ),
                          suffixIcon: IconButton(
                            onPressed: () =>
                                setState(() => _obscurePass = !_obscurePass),
                            icon: Icon(
                              _obscurePass
                                  ? Icons.visibility_outlined
                                  : Icons.visibility_off_outlined,
                              color: AppColors.muted,
                            ),
                          ),
                          hintText: AppLanguage.text(context, 'Password'),
                          filled: true,
                          fillColor: AppColors.n50,
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(999),
                            borderSide: const BorderSide(
                              color: AppColors.outline,
                            ),
                          ),
                          enabledBorder: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(999),
                            borderSide: const BorderSide(
                              color: AppColors.outline,
                            ),
                          ),
                          focusedBorder: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(999),
                            borderSide: const BorderSide(
                              color: AppColors.amber,
                              width: 1.8,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 16),
                      DesignButton(
                        _loggingIn
                            ? AppLanguage.text(context, 'Signing in…')
                            : AppLanguage.text(context, 'Sign In'),
                        icon: Icons.login_rounded,
                        height: 50,
                        onPressed: _loggingIn ? null : _loginWithEmail,
                      ),
                    ] else ...[
                    TextField(
                      controller: _phoneCtrl,
                      focusNode: _phoneFocus,
                      keyboardType: TextInputType.phone,
                      autofillHints: const [
                        AutofillHints.telephoneNumberNational,
                      ],
                      inputFormatters: [
                        FilteringTextInputFormatter.digitsOnly,
                        LengthLimitingTextInputFormatter(10),
                      ],
                      onChanged: (_) {
                        if (_otpSent) {
                          setState(() {
                            _otpSent = false;
                            _otpCtrl.clear();
                          });
                        }
                      },
                      decoration: InputDecoration(
                        prefixIcon: const Icon(
                          Icons.chat_rounded,
                          color: Color(0xFF25D366),
                        ),
                        prefixText: '+91  ',
                        hintText: 'WhatsApp number',
                        filled: true,
                        fillColor: AppColors.n50,
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(999),
                          borderSide: const BorderSide(
                            color: AppColors.outline,
                          ),
                        ),
                        enabledBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(999),
                          borderSide: const BorderSide(
                            color: AppColors.outline,
                          ),
                        ),
                        focusedBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(999),
                          borderSide: const BorderSide(
                            color: AppColors.amber,
                            width: 1.8,
                          ),
                        ),
                      ),
                      onSubmitted: (_) {
                        if (!_sendingOtp && !_otpSent) _requestOtp();
                      },
                    ),
                    const SizedBox(height: 12),

                    if (!_otpSent) ...[
                      CheckboxListTile(
                        value: _dpdpConsent,
                        onChanged: _sendingOtp
                            ? null
                            : (v) => setState(() {
                                _dpdpConsent = v ?? false;
                                if (_dpdpConsent) _error = null;
                              }),
                        contentPadding: EdgeInsets.zero,
                        dense: true,
                        controlAffinity: ListTileControlAffinity.leading,
                        title: Text(
                          'I explicitly consent to Aditya Media processing my mobile number & profile data as described in the Privacy Policy (DPDP Act, 2023).',
                          style: t.bodySmall?.copyWith(
                            color: AppColors.muted,
                            height: 1.35,
                          ),
                        ),
                      ),
                      const SizedBox(height: 8),
                      DesignButton(
                        _sendingOtp
                            ? AppLanguage.text(context, 'Sending…')
                            : AppLanguage.text(context, 'Send OTP'),
                        icon: Icons.chevron_right_rounded,
                        height: 50,
                        onPressed: _sendingOtp ? null : _requestOtp,
                      ),
                    ]
                    else ...[
                      // Dynamic manual OTP boxes (4, 5, or 6 digits)
                      Text(
                        AppLanguage.text(
                          context,
                          'Enter $_otpLength-digit WhatsApp OTP sent to $_normalizedPhone',
                        ),
                        textAlign: TextAlign.center,
                        style: t.bodySmall?.copyWith(color: AppColors.muted),
                      ),
                      const SizedBox(height: 12),
                      _DynamicOtpBoxes(
                        controller: _otpCtrl,
                        focusNode: _otpFocus,
                        length: _otpLength,
                        onChanged: (_) => setState(() => _error = null),
                        onCompleted: (_) => _verifyOtp(),
                      ),
                      const SizedBox(height: 12),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            _secondsLeft > 0
                                ? 'Resend in ${_secondsLeft}s'
                                : 'Did not receive OTP?',
                            style: t.bodySmall?.copyWith(
                              color: AppColors.muted,
                            ),
                          ),
                          TextButton(
                            onPressed: (_secondsLeft > 0 || _sendingOtp)
                                ? null
                                : _requestOtp,
                            child: Text(
                              _sendingOtp ? 'Sending…' : 'Resend OTP',
                              style: t.labelSmall?.copyWith(
                                color: AppColors.crimson,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      DesignButton(
                        _verifying
                            ? AppLanguage.text(context, 'Verifying…')
                            : AppLanguage.text(context, 'Verify & Continue'),
                        icon: Icons.chevron_right_rounded,
                        height: 50,
                        onPressed: _verifying ? null : _verifyOtp,
                      ),
                    ],
                    ],

                    if (_error != null) ...[
                      const SizedBox(height: 12),
                      Text(
                        _error!,
                        textAlign: TextAlign.center,
                        style: t.bodySmall?.copyWith(color: AppColors.error),
                      ),
                    ],

                    const SizedBox(height: 20),
                    Row(
                      children: [
                        const Expanded(
                          child: Divider(color: AppColors.outline),
                        ),
                        Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 12),
                          child: Text(
                            'OR',
                            style: t.labelSmall?.copyWith(
                              color: AppColors.muted,
                            ),
                          ),
                        ),
                        const Expanded(
                          child: Divider(color: AppColors.outline),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),

                    // Create Account Button
                    OutlinedButton.icon(
                      style: OutlinedButton.styleFrom(
                        minimumSize: const Size.fromHeight(48),
                        shape: const StadiumBorder(),
                        side: const BorderSide(
                          color: AppColors.brown,
                          width: 1.4,
                        ),
                        backgroundColor: AppColors.brown.withValues(
                          alpha: 0.06,
                        ),
                        foregroundColor: AppColors.brown,
                      ),
                      onPressed: (_sendingOtp || _verifying || _loggingIn)
                          ? null
                          : () => context.push('/register'),
                      icon: const Icon(
                        Icons.person_add_alt_1_rounded,
                        color: AppColors.brown,
                        size: 20,
                      ),
                      label: Text(
                        AppLanguage.text(context, 'Create New Account'),
                        style: t.labelLarge?.copyWith(
                          color: AppColors.brown,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),

                    const SizedBox(height: 16),
                    Center(
                      child: Wrap(
                        alignment: WrapAlignment.center,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        spacing: 4,
                        children: [
                          const Icon(
                            Icons.verified_user_rounded,
                            size: 15,
                            color: AppColors.brown,
                          ),
                          TextButton(
                            style: TextButton.styleFrom(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 6,
                              ),
                              minimumSize: Size.zero,
                              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                            ),
                            onPressed: () => context.push('/legal?tab=privacy'),
                            child: Text(
                              AppLanguage.text(context, 'Privacy Policy'),
                              style: t.bodySmall?.copyWith(
                                color: AppColors.brown,
                                fontWeight: FontWeight.w600,
                                decoration: TextDecoration.underline,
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
                              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                            ),
                            onPressed: () => context.push('/legal?tab=terms'),
                            child: Text(
                              AppLanguage.text(context, 'Terms & Conditions'),
                              style: t.bodySmall?.copyWith(
                                color: AppColors.brown,
                                fontWeight: FontWeight.w600,
                                decoration: TextDecoration.underline,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Dynamic manual OTP entry boxes (renders 4, 5, or 6 boxes with zero auto-fill).
class _DynamicOtpBoxes extends StatelessWidget {
  const _DynamicOtpBoxes({
    required this.controller,
    required this.focusNode,
    required this.length,
    required this.onChanged,
    required this.onCompleted,
  });

  final TextEditingController controller;
  final FocusNode focusNode;
  final int length;
  final ValueChanged<String> onChanged;
  final ValueChanged<String> onCompleted;

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (c, constraints) => GestureDetector(
      onTap: focusNode.requestFocus,
      child: SizedBox(
        height: 50,
        child: Stack(
          children: [
            AnimatedBuilder(
              animation: Listenable.merge([controller, focusNode]),
              builder: (c, _) => Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  for (int i = 0; i < length; i++)
                    Container(
                      width:
                          (constraints.maxWidth - (length - 1) * 10) / length,
                      height: 50,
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
