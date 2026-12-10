import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../providers/app_providers.dart';
import '../../providers/auth_controller.dart';
import '../../core/theme/app_colors.dart';
import '../../widgets/design_widgets.dart';

/// OTP Login / Welcome — spec section 3: brown header area with logo +
/// wordmark, cream card below with phone input (+91 prefix, change link),
/// amber Verify/Send-OTP button, underlined "Skip as Guest" link and a
/// T&C/privacy footnote.
class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});
  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _controller = TextEditingController();
  final _focusNode = FocusNode();
  bool _loading = false;
  String? _error;

  @override
  void dispose() {
    _controller.dispose();
    _focusNode.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final raw = _controller.text.trim();
    final phone = raw.startsWith('+') ? raw : '+91$raw';
    if (raw.length < 10) {
      setState(() => _error = 'Enter a valid mobile number');
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final devCode = await ref.read(authRepositoryProvider).requestOtp(phone);
      if (!mounted) return;
      context.push('/otp', extra: phone);
      if (devCode != null) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text('Dev OTP: $devCode')));
      }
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
              padding: const EdgeInsets.symmetric(vertical: 24),
              child: Column(
                children: [
                  Container(
                    width: 64,
                    height: 64,
                    padding: const EdgeInsets.all(4),
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      border: Border.all(color: AppColors.amber, width: 2),
                    ),
                    child: const DesignImage(
                      'otp_login_welcome',
                      0,
                      radius: 99,
                    ),
                  ),
                  const SizedBox(height: 12),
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
                decoration: BoxDecoration(
                  color: Theme.of(context).scaffoldBackgroundColor,
                  borderRadius: const BorderRadius.vertical(
                    top: Radius.circular(24),
                  ),
                ),
                child: SingleChildScrollView(
                  padding: const EdgeInsets.fromLTRB(16, 24, 16, 16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Welcome to Aditya Media', style: t.headlineMedium),
                      const SizedBox(height: 8),
                      Text(
                        'Enter your mobile number to get started.',
                        style: t.bodyMedium,
                      ),
                      const SizedBox(height: 24),
                      TextField(
                        controller: _controller,
                        focusNode: _focusNode,
                        keyboardType: TextInputType.phone,
                        autofillHints: const [
                          AutofillHints.telephoneNumberNational,
                        ],
                        inputFormatters: [
                          FilteringTextInputFormatter.digitsOnly,
                          LengthLimitingTextInputFormatter(10),
                        ],
                        decoration: const InputDecoration(
                          prefixText: '+91  ',
                          hintText: 'Mobile number',
                        ),
                        onSubmitted: (_) {
                          if (!_loading) _submit();
                        },
                      ),
                      if (_error != null) ...[
                        const SizedBox(height: 12),
                        Text(
                          _error!,
                          style: t.bodySmall?.copyWith(color: AppColors.error),
                        ),
                      ],
                      const SizedBox(height: 24),
                      SizedBox(
                        width: double.infinity,
                        child: DesignButton(
                          _loading ? 'Sending…' : 'Send OTP',
                          onPressed: _loading ? null : _submit,
                        ),
                      ),
                      const SizedBox(height: 16),
                      Center(
                        child: TextButton(
                          onPressed: () {
                            ref
                                .read(authControllerProvider.notifier)
                                .continueAsGuest();
                            context.go('/home');
                          },
                          child: const Text(
                            'Continue as Guest',
                            style: TextStyle(
                              decoration: TextDecoration.underline,
                              color: AppColors.muted,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 48),
                      Center(
                        child: TextButton(
                          onPressed: () => context.push('/legal'),
                          child: Text(
                            'Protected under DPDP Privacy Policy & Terms.',
                            style: t.bodySmall,
                            textAlign: TextAlign.center,
                          ),
                        ),
                      ),
                    ],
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
