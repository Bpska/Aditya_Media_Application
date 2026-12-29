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

const _whatsappGreen = Color(0xFF25D366);
const _whatsappDark = Color(0xFF075E54);

class CreateAccountScreen extends ConsumerStatefulWidget {
  const CreateAccountScreen({super.key});

  @override
  ConsumerState<CreateAccountScreen> createState() =>
      _CreateAccountScreenState();
}

class _CreateAccountScreenState extends ConsumerState<CreateAccountScreen> {
  final _nameCtrl = TextEditingController();
  final _whatsappCtrl = TextEditingController();
  final _gmailCtrl = TextEditingController();
  final _passCtrl = TextEditingController();
  final _otpCtrl = TextEditingController();
  final _otpFocus = FocusNode();

  bool _dpdpConsent = false;
  bool _obscurePass = true;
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
    _nameCtrl.dispose();
    _whatsappCtrl.dispose();
    _gmailCtrl.dispose();
    _passCtrl.dispose();
    _otpCtrl.dispose();
    _otpFocus.dispose();
    super.dispose();
  }

  String get _normalizedPhone {
    final raw = _whatsappCtrl.text.trim();
    return raw.startsWith('+') ? raw : '+91$raw';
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

  String? _validateForm() {
    final name = _nameCtrl.text.trim();
    final phone = _whatsappCtrl.text.trim();
    final gmail = _gmailCtrl.text.trim();
    final pass = _passCtrl.text;
    if (name.length < 2) {
      return 'Enter your full name';
    }
    if (phone.length < 10) {
      return 'Enter a valid 10-digit WhatsApp number';
    }
    if (gmail.isEmpty ||
        !RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(gmail)) {
      return 'Enter a valid Gmail address';
    }
    if (pass.length < 6) {
      return 'Create a password (min 6 characters)';
    }
    if (!_dpdpConsent) {
      return 'Please accept the Privacy Policy & DPDP data consent to continue';
    }
    return null;
  }

  Future<void> _sendWhatsappOtp() async {
    final validationError = _validateForm();
    if (validationError != null) {
      setState(() => _error = validationError);
      return;
    }
    setState(() {
      _sendingOtp = true;
      _error = null;
    });
    try {
      final result = await ref
          .read(authRepositoryProvider)
          .requestOtp(_normalizedPhone, channel: 'whatsapp');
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
          backgroundColor: _whatsappDark,
        ),
      );
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _sendingOtp = false);
    }
  }

  Future<void> _verifyAndCreate() async {
    if (_verifying) return;
    final code = _otpCtrl.text.trim();
    if (code.length < _otpLength) {
      setState(() => _error = 'Enter the $_otpLength-digit WhatsApp OTP');
      return;
    }
    setState(() {
      _verifying = true;
      _error = null;
    });
    try {
      final user = await ref
          .read(authRepositoryProvider)
          .verifyOtp(
            _normalizedPhone,
            code,
            name: _nameCtrl.text.trim(),
            email: _gmailCtrl.text.trim().toLowerCase(),
            password: _passCtrl.text,
          );
      if (!mounted) return;
      ref.read(authControllerProvider.notifier).setAuthenticated(user);
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _verifying = false);
    }
  }

  InputDecoration _pillDecoration({
    required String hint,
    required IconData icon,
    Color iconColor = AppColors.brown,
    String? prefixText,
  }) => InputDecoration(
    prefixIcon: Icon(icon, color: iconColor),
    prefixText: prefixText,
    hintText: hint,
    filled: true,
    fillColor: AppColors.n50,
    border: OutlineInputBorder(
      borderRadius: BorderRadius.circular(999),
      borderSide: const BorderSide(color: AppColors.outline),
    ),
    enabledBorder: OutlineInputBorder(
      borderRadius: BorderRadius.circular(999),
      borderSide: const BorderSide(color: AppColors.outline),
    ),
    focusedBorder: OutlineInputBorder(
      borderRadius: BorderRadius.circular(999),
      borderSide: const BorderSide(color: AppColors.amber, width: 1.8),
    ),
  );

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Scaffold(
      backgroundColor: Colors.white,
      body: Stack(
        children: [
          Positioned(
            top: -80,
            right: -50,
            child: Container(
              width: 240,
              height: 240,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                gradient: RadialGradient(
                  colors: [
                    _whatsappGreen.withValues(alpha: 0.16),
                    Colors.transparent,
                  ],
                ),
              ),
            ),
          ),
          Positioned(
            bottom: -90,
            left: -50,
            child: Container(
              width: 250,
              height: 250,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                gradient: RadialGradient(
                  colors: [
                    AppColors.amber.withValues(alpha: 0.2),
                    Colors.transparent,
                  ],
                ),
              ),
            ),
          ),
          SafeArea(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(22, 12, 22, 24),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Align(
                    alignment: Alignment.centerLeft,
                    child: IconButton(
                      onPressed: () {
                        if (context.canPop()) {
                          context.pop();
                        } else {
                          context.go('/login');
                        }
                      },
                      icon: const Icon(Icons.arrow_back_rounded),
                      style: IconButton.styleFrom(
                        backgroundColor: AppColors.n50,
                        foregroundColor: AppColors.brown,
                      ),
                    ),
                  ),
                  const SizedBox(height: 6),
                  Center(
                    child: Container(
                      width: 84,
                      height: 84,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: Colors.white,
                        boxShadow: [
                          BoxShadow(
                            color: AppColors.amber.withValues(alpha: 0.24),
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
                  ),
                  const SizedBox(height: 14),
                  Text(
                    AppLanguage.text(context, 'Create Account'),
                    textAlign: TextAlign.center,
                    style: t.headlineMedium?.copyWith(
                      fontWeight: FontWeight.w800,
                      color: AppColors.brown,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    AppLanguage.text(
                      context,
                      'Join Aditya Media with WhatsApp OTP verification.',
                    ),
                    textAlign: TextAlign.center,
                    style: t.bodyMedium?.copyWith(color: AppColors.muted),
                  ),
                  const SizedBox(height: 22),

                  // Full Name
                  TextField(
                    controller: _nameCtrl,
                    textCapitalization: TextCapitalization.words,
                    textInputAction: TextInputAction.next,
                    autofillHints: const [AutofillHints.name],
                    onChanged: (_) => setState(() => _error = null),
                    decoration: _pillDecoration(
                      hint: AppLanguage.text(context, 'Full Name'),
                      icon: Icons.person_outline_rounded,
                    ),
                  ),
                  const SizedBox(height: 12),

                  // WhatsApp Number
                  TextField(
                    controller: _whatsappCtrl,
                    enabled: !_otpSent,
                    keyboardType: TextInputType.phone,
                    textInputAction: TextInputAction.next,
                    autofillHints: const [
                      AutofillHints.telephoneNumberNational,
                    ],
                    inputFormatters: [
                      FilteringTextInputFormatter.digitsOnly,
                      LengthLimitingTextInputFormatter(10),
                    ],
                    onChanged: (_) => setState(() => _error = null),
                    decoration: _pillDecoration(
                      hint: AppLanguage.text(context, 'WhatsApp Number'),
                      icon: Icons.chat_rounded,
                      iconColor: _whatsappGreen,
                      prefixText: '+91  ',
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.only(left: 14, top: 4, bottom: 8),
                    child: Row(
                      children: [
                        const Icon(
                          Icons.verified_rounded,
                          size: 14,
                          color: _whatsappDark,
                        ),
                        const SizedBox(width: 5),
                        Expanded(
                          child: Text(
                            AppLanguage.text(
                              context,
                              'Verification OTP will be sent to your WhatsApp number',
                            ),
                            style: t.bodySmall?.copyWith(
                              color: _whatsappDark,
                              fontSize: 11.5,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),

                  // Gmail Address
                  TextField(
                    controller: _gmailCtrl,
                    keyboardType: TextInputType.emailAddress,
                    textInputAction: TextInputAction.next,
                    autofillHints: const [AutofillHints.email],
                    onChanged: (_) => setState(() => _error = null),
                    decoration: _pillDecoration(
                      hint: AppLanguage.text(context, 'Gmail Address'),
                      icon: Icons.mail_outline_rounded,
                      iconColor: AppColors.error,
                    ),
                  ),
                  const SizedBox(height: 12),

                  // Password (for direct Email + Password sign-in next time)
                  TextField(
                    controller: _passCtrl,
                    obscureText: _obscurePass,
                    textInputAction: TextInputAction.done,
                    autofillHints: const [AutofillHints.newPassword],
                    onChanged: (_) => setState(() => _error = null),
                    decoration: _pillDecoration(
                      hint: AppLanguage.text(
                        context,
                        'Create Password (min 6 chars)',
                      ),
                      icon: Icons.lock_outline_rounded,
                      iconColor: AppColors.brown,
                    ).copyWith(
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
                    ),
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
                        'I explicitly consent to Aditya Media processing my name, WhatsApp number & Gmail as described in the Privacy Policy (DPDP Act, 2023).',
                        style: t.bodySmall?.copyWith(
                          color: AppColors.muted,
                          height: 1.35,
                        ),
                      ),
                    ),
                    const SizedBox(height: 10),
                    DesignButton(
                      _sendingOtp
                          ? AppLanguage.text(context, 'Sending WhatsApp OTP…')
                          : AppLanguage.text(context, 'Send WhatsApp OTP'),
                      icon: Icons.chat_rounded,
                      height: 50,
                      onPressed: _sendingOtp ? null : _sendWhatsappOtp,
                    ),
                  ] else ...[
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 10,
                      ),
                      decoration: BoxDecoration(
                        color: _whatsappGreen.withValues(alpha: 0.1),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(
                          color: _whatsappGreen.withValues(alpha: 0.35),
                        ),
                      ),
                      child: Row(
                        children: [
                          const Icon(
                            Icons.chat_rounded,
                            color: _whatsappDark,
                            size: 20,
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              'Enter $_otpLength-digit OTP sent to WhatsApp $_normalizedPhone',
                              style: t.bodySmall?.copyWith(
                                color: _whatsappDark,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                          TextButton(
                            onPressed: _verifying
                                ? null
                                : () => setState(() {
                                    _otpSent = false;
                                    _otpCtrl.clear();
                                    _error = null;
                                  }),
                            style: TextButton.styleFrom(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 8,
                              ),
                              minimumSize: Size.zero,
                              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                            ),
                            child: const Text('Edit'),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),
                    _CreateAccountOtpBoxes(
                      controller: _otpCtrl,
                      focusNode: _otpFocus,
                      length: _otpLength,
                      onChanged: (_) => setState(() => _error = null),
                      onCompleted: (_) => _verifyAndCreate(),
                    ),
                    const SizedBox(height: 10),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          _secondsLeft > 0
                              ? 'Resend in ${_secondsLeft}s'
                              : 'Did not receive WhatsApp OTP?',
                          style: t.bodySmall?.copyWith(color: AppColors.muted),
                        ),
                        TextButton(
                          onPressed: (_secondsLeft > 0 || _sendingOtp)
                              ? null
                              : _sendWhatsappOtp,
                          child: Text(
                            _sendingOtp ? 'Sending…' : 'Resend OTP',
                            style: t.labelSmall?.copyWith(
                              color: _whatsappDark,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    DesignButton(
                      _verifying
                          ? AppLanguage.text(context, 'Creating Account…')
                          : AppLanguage.text(context, 'Verify & Create Account'),
                      icon: Icons.check_circle_outline_rounded,
                      height: 50,
                      onPressed: _verifying ? null : _verifyAndCreate,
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

                  const SizedBox(height: 18),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        AppLanguage.text(context, 'Already have an account?'),
                        style: t.bodySmall?.copyWith(color: AppColors.muted),
                      ),
                      TextButton(
                        onPressed: () {
                          if (context.canPop()) {
                            context.pop();
                          } else {
                            context.go('/login');
                          }
                        },
                        child: Text(
                          AppLanguage.text(context, 'Sign In'),
                          style: t.labelLarge?.copyWith(
                            color: AppColors.brown,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _CreateAccountOtpBoxes extends StatelessWidget {
  const _CreateAccountOtpBoxes({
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
                              ? _whatsappGreen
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
                    labelText: 'WhatsApp OTP',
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
