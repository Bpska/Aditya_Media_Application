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

  bool _sendingOtp = false;
  bool _verifying = false;
  bool _otpSent = false;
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
    super.dispose();
  }

  void _startCountdown() {
    _timer?.cancel();
    setState(() => _secondsLeft = 45);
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

  Future<void> _requestOtp() async {
    final raw = _phoneCtrl.text.trim();
    if (raw.length < 10) {
      setState(() => _error = 'Enter a valid mobile number');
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
      if (result.devCode != null) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text('Dev OTP: ${result.devCode}')));
      }
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _sendingOtp = false);
    }
  }

  Future<void> _verifyOtp() async {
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
          (user.email == null || user.email!.trim().isEmpty) ||
          (user.gender == null || user.gender!.trim().isEmpty);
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

  Future<void> _openGmailLogin() async {
    final emailCtrl = TextEditingController();
    final passCtrl = TextEditingController();
    var obscure = true;
    var busy = false;
    String? modalError;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (sheetCtx) => StatefulBuilder(
        builder: (sheetCtx, setSheetState) => SafeArea(
          child: Padding(
            padding: EdgeInsets.fromLTRB(
              20,
              8,
              20,
              MediaQuery.viewInsetsOf(sheetCtx).bottom + 24,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  AppLanguage.text(context, 'Continue with Gmail'),
                  style: Theme.of(sheetCtx).textTheme.titleLarge
                      ?.copyWith(fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 4),
                Text(
                  AppLanguage.text(
                    context,
                    'Sign in directly using your registered Gmail and password.',
                  ),
                  style: Theme.of(sheetCtx).textTheme.bodySmall,
                ),
                const SizedBox(height: 16),
                TextField(
                  controller: emailCtrl,
                  keyboardType: TextInputType.emailAddress,
                  textInputAction: TextInputAction.next,
                  decoration: const InputDecoration(
                    labelText: 'Gmail / Email Address',
                    prefixIcon: Icon(Icons.mail_outline_rounded),
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: passCtrl,
                  obscureText: obscure,
                  decoration: InputDecoration(
                    labelText: 'Password',
                    prefixIcon: const Icon(Icons.lock_outline_rounded),
                    suffixIcon: IconButton(
                      onPressed: () => setSheetState(() => obscure = !obscure),
                      icon: Icon(
                        obscure
                            ? Icons.visibility_outlined
                            : Icons.visibility_off_outlined,
                      ),
                    ),
                  ),
                ),
                if (modalError != null) ...[
                  const SizedBox(height: 10),
                  Text(
                    modalError!,
                    style: Theme.of(sheetCtx).textTheme.bodySmall
                        ?.copyWith(color: AppColors.error),
                  ),
                ],
                const SizedBox(height: 18),
                DesignButton(
                  busy ? 'Signing in…' : 'Sign In with Gmail',
                  height: 48,
                  onPressed: busy
                      ? null
                      : () async {
                          final email = emailCtrl.text.trim();
                          final password = passCtrl.text;
                          if (email.isEmpty || !email.contains('@')) {
                            setSheetState(
                              () => modalError = 'Enter a valid Gmail address',
                            );
                            return;
                          }
                          if (password.length < 6) {
                            setSheetState(
                              () => modalError = 'Enter your password',
                            );
                            return;
                          }
                          setSheetState(() {
                            busy = true;
                            modalError = null;
                          });
                          try {
                            final user = await ref
                                .read(authRepositoryProvider)
                                .loginWithEmail(email, password);
                            if (!sheetCtx.mounted) return;
                            Navigator.of(sheetCtx).pop();
                            ref
                                .read(authControllerProvider.notifier)
                                .setAuthenticated(user);
                          } catch (e) {
                            if (sheetCtx.mounted) {
                              setSheetState(() {
                                busy = false;
                                modalError = e.toString();
                              });
                            }
                          }
                        },
                ),
              ],
            ),
          ),
        ),
      ),
    );
    await Future<void>.delayed(const Duration(milliseconds: 250));
    emailCtrl.dispose();
    passCtrl.dispose();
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
                        'Enter your mobile number to get started.',
                      ),
                      textAlign: TextAlign.center,
                      style: t.bodyMedium?.copyWith(color: AppColors.muted),
                    ),
                    const SizedBox(height: 24),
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
                          Icons.phone_rounded,
                          color: AppColors.brown,
                        ),
                        prefixText: '+91  ',
                        hintText: 'Mobile number',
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
                    const SizedBox(height: 16),

                    if (!_otpSent)
                      DesignButton(
                        _sendingOtp
                            ? AppLanguage.text(context, 'Sending…')
                            : AppLanguage.text(context, 'Send OTP'),
                        icon: Icons.chevron_right_rounded,
                        height: 50,
                        onPressed: _sendingOtp ? null : _requestOtp,
                      )
                    else ...[
                      // Dynamic manual OTP boxes (4, 5, or 6 digits)
                      Text(
                        AppLanguage.text(
                          context,
                          'Enter $_otpLength-digit OTP sent to $_normalizedPhone',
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

                    // Direct Gmail Login Button
                    OutlinedButton.icon(
                      style: OutlinedButton.styleFrom(
                        minimumSize: const Size.fromHeight(48),
                        shape: const StadiumBorder(),
                        side: const BorderSide(color: AppColors.outline),
                        backgroundColor: AppColors.n50,
                        foregroundColor: AppColors.ink,
                      ),
                      onPressed: (_sendingOtp || _verifying)
                          ? null
                          : _openGmailLogin,
                      icon: const Icon(
                        Icons.mail_rounded,
                        color: AppColors.error,
                        size: 20,
                      ),
                      label: Text(
                        AppLanguage.text(context, 'Continue with Gmail'),
                        style: t.labelLarge?.copyWith(
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),

                    const SizedBox(height: 8),
                    TextButton(
                      onPressed: (_sendingOtp || _verifying)
                          ? null
                          : () {
                              ref
                                  .read(authControllerProvider.notifier)
                                  .continueAsGuest();
                              context.go('/home');
                            },
                      child: Text(
                        AppLanguage.text(context, 'Continue as Guest'),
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
