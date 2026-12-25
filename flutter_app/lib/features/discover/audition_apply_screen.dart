import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/config/app_language.dart';
import '../../core/network/dio_client.dart';
import '../../core/theme/app_colors.dart';
import '../../providers/app_providers.dart';
import '../../providers/auth_controller.dart';
import '../../widgets/design_widgets.dart';
import 'discover_screens.dart' show castingMineProvider;

enum AuditionFieldType { text, multiline, phone, email, select, documentSlot }

/// Modular schema definition so custom fields and document upload widgets
/// can be plugged in without rewriting [AuditionApplyScreen].
class AuditionFieldSchema {
  const AuditionFieldSchema({
    required this.key,
    required this.label,
    required this.type,
    this.hint,
    this.required = true,
    this.maxLength = 160,
    this.options = const [],
  });

  final String key;
  final String label;
  final AuditionFieldType type;
  final String? hint;
  final bool required;
  final int maxLength;
  final List<String> options;
}

const List<AuditionFieldSchema> defaultAuditionFormSchema = [
  AuditionFieldSchema(
    key: 'fullName',
    label: 'Full Name',
    type: AuditionFieldType.text,
    hint: 'Enter your full stage or legal name',
  ),
  AuditionFieldSchema(
    key: 'contactPhone',
    label: 'Contact Number',
    type: AuditionFieldType.phone,
    hint: '10-digit mobile / WhatsApp number',
    maxLength: 15,
  ),
  AuditionFieldSchema(
    key: 'email',
    label: 'Email ID',
    type: AuditionFieldType.email,
    hint: 'Confirmation & Serial Number will be emailed here',
    maxLength: 120,
  ),
  AuditionFieldSchema(
    key: 'roleCategory',
    label: 'Preferred Role Category',
    type: AuditionFieldType.select,
    options: [
      'Lead Actor / Actress',
      'Supporting Role',
      'Comedian / Character Artist',
      'Singer / Musician',
      'Dancer / Choreographer',
      'Backstage / Technical Crew',
    ],
  ),
  AuditionFieldSchema(
    key: 'district',
    label: 'District / City',
    type: AuditionFieldType.text,
    hint: 'e.g. Cuttack, Puri, Bhubaneswar',
  ),
  AuditionFieldSchema(
    key: 'experience',
    label: 'Acting / Stage Experience',
    type: AuditionFieldType.multiline,
    hint: 'Mention Jatra troupes, theatre, film, or training experience',
    maxLength: 1200,
  ),
  AuditionFieldSchema(
    key: 'portfolioLink',
    label: 'Audition Video / Portfolio Link (Optional)',
    type: AuditionFieldType.text,
    hint: 'YouTube, Drive, or Instagram reel URL',
    required: false,
    maxLength: 300,
  ),
  AuditionFieldSchema(
    key: 'documents',
    label: 'Identity & Headshot Documents',
    type: AuditionFieldType.documentSlot,
    hint: 'Document & photo upload slots will activate here once finalized.',
    required: false,
  ),
];

class AuditionApplyScreen extends ConsumerStatefulWidget {
  const AuditionApplyScreen({
    super.key,
    required this.opportunityId,
    required this.title,
    this.location,
    this.schema = defaultAuditionFormSchema,
  });

  final String opportunityId;
  final String title;
  final String? location;
  final List<AuditionFieldSchema> schema;

  @override
  ConsumerState<AuditionApplyScreen> createState() =>
      _AuditionApplyScreenState();
}

class _AuditionApplyScreenState extends ConsumerState<AuditionApplyScreen> {
  final _formKey = GlobalKey<FormState>();
  final Map<String, TextEditingController> _controllers = {};
  final Map<String, String?> _selected = {};
  bool _submitting = false;

  @override
  void initState() {
    super.initState();
    final user = ref.read(authControllerProvider).user;
    for (final field in widget.schema) {
      if (field.type == AuditionFieldType.select) {
        _selected[field.key] =
            field.options.isNotEmpty ? field.options.first : null;
      } else if (field.type != AuditionFieldType.documentSlot) {
        final initial = switch (field.key) {
          'fullName' => user?.name ?? '',
          'contactPhone' => user?.phone ?? '',
          'email' => user?.email ?? '',
          'district' => user?.district ?? '',
          _ => '',
        };
        _controllers[field.key] = TextEditingController(text: initial);
      }
    }
  }

  @override
  void dispose() {
    for (final c in _controllers.values) {
      c.dispose();
    }
    super.dispose();
  }

  String _composeStatement() {
    final buffer = StringBuffer();
    for (final field in widget.schema) {
      if (field.type == AuditionFieldType.documentSlot) continue;
      final value = field.type == AuditionFieldType.select
          ? (_selected[field.key] ?? '')
          : (_controllers[field.key]?.text.trim() ?? '');
      if (value.isNotEmpty) {
        buffer.writeln('${field.label}: $value');
      }
    }
    return buffer.toString().trim();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    if (ref.read(authControllerProvider).status != AuthStatus.authenticated) {
      context.push('/login');
      return;
    }
    setState(() => _submitting = true);
    try {
      final statement = _composeStatement();
      final email = _controllers['email']?.text.trim().toLowerCase() ?? '';
      final res = await ref.read(dioClientProvider).dio.post(
        '/opportunities/${widget.opportunityId}/applications',
        data: {
          'statement': statement,
          if (email.isNotEmpty) 'email': email,
        },
      );
      if (!mounted) return;
      ref.invalidate(castingMineProvider);
      final unwrapped = DioClient.unwrap(res);
      final serial = unwrapped is Map<String, dynamic>
          ? unwrapped['serialNumber'] as String?
          : null;
      final emailSent = unwrapped is Map<String, dynamic>
          ? unwrapped['emailSent'] == true
          : false;
      final emailTarget = unwrapped is Map<String, dynamic>
          ? (unwrapped['emailTarget'] as String?) ?? email
          : email;
      final emailSuffix = emailSent && emailTarget.isNotEmpty
          ? ' • Confirmation email sent to $emailTarget'
          : '';
      final msg = serial != null && serial.isNotEmpty
          ? '${AppLanguage.text(context, 'Application submitted')} ($serial)$emailSuffix'
          : AppLanguage.text(context, 'Application submitted');
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(msg), duration: const Duration(seconds: 5)),
      );
      context.pop(true);
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(DioClient.toApiException(error).message)),
        );
      }
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Scaffold(
      appBar: DesignHeader(
        AppLanguage.text(context, 'Audition Application'),
        subtitle: widget.location,
        dark: true,
      ),
      body: SafeArea(
        child: Form(
          key: _formKey,
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 112),
            children: [
              DesignCard(
                color: AppColors.brownDeep,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      AppLanguage.text(context, 'APPLYING FOR'),
                      style: t.labelSmall?.copyWith(color: AppColors.amber),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      widget.title,
                      style: t.titleLarge?.copyWith(
                        color: Colors.white,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    if (widget.location != null &&
                        widget.location!.isNotEmpty) ...[
                      const SizedBox(height: 4),
                      Text(
                        widget.location!,
                        style: t.bodySmall?.copyWith(color: Colors.white70),
                      ),
                    ],
                  ],
                ),
              ),
              const SizedBox(height: 16),
              for (final field in widget.schema) ...[
                _buildField(context, field),
                const SizedBox(height: 14),
              ],
              const SizedBox(height: 8),
              DesignButton(
                _submitting
                    ? AppLanguage.text(context, 'Submitting…')
                    : AppLanguage.text(context, 'Submit Application'),
                icon: Icons.send_rounded,
                height: 50,
                onPressed: _submitting ? null : _submit,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildField(BuildContext context, AuditionFieldSchema field) {
    final t = Theme.of(context).textTheme;
    final label = AppLanguage.text(context, field.label);
    final hint = field.hint == null ? null : AppLanguage.text(context, field.hint!);

    switch (field.type) {
      case AuditionFieldType.select:
        return DropdownButtonFormField<String>(
          initialValue: _selected[field.key],
          decoration: InputDecoration(
            labelText: label,
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
          ),
          items: [
            for (final opt in field.options)
              DropdownMenuItem(value: opt, child: Text(opt)),
          ],
          onChanged: (val) => setState(() => _selected[field.key] = val),
          validator: field.required
              ? (val) => (val == null || val.isEmpty)
                  ? AppLanguage.text(context, 'Please select an option')
                  : null
              : null,
        );

      case AuditionFieldType.documentSlot:
        return DesignCard(
          border: true,
          child: Row(
            children: [
              Container(
                width: 42,
                height: 42,
                decoration: BoxDecoration(
                  color: AppColors.amber.withValues(alpha: 0.14),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: const Icon(
                  Icons.upload_file_rounded,
                  color: AppColors.brown,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      label,
                      style: t.titleSmall?.copyWith(fontWeight: FontWeight.w600),
                    ),
                    if (hint != null) ...[
                      const SizedBox(height: 2),
                      Text(hint, style: t.bodySmall),
                    ],
                  ],
                ),
              ),
            ],
          ),
        );

      case AuditionFieldType.email:
      case AuditionFieldType.phone:
      case AuditionFieldType.multiline:
      case AuditionFieldType.text:
        return TextFormField(
          controller: _controllers[field.key],
          maxLength: field.maxLength,
          maxLines: field.type == AuditionFieldType.multiline ? 4 : 1,
          keyboardType: field.type == AuditionFieldType.phone
              ? TextInputType.phone
              : (field.type == AuditionFieldType.email
                    ? TextInputType.emailAddress
                    : (field.type == AuditionFieldType.multiline
                          ? TextInputType.multiline
                          : TextInputType.text)),
          inputFormatters: field.type == AuditionFieldType.phone
              ? [FilteringTextInputFormatter.allow(RegExp(r'[0-9+]'))]
              : null,
          decoration: InputDecoration(
            labelText: label,
            hintText: hint,
            prefixIcon: field.type == AuditionFieldType.email
                ? const Icon(Icons.mail_outline_rounded)
                : null,
            alignLabelWithHint: field.type == AuditionFieldType.multiline,
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
          ),
          validator: field.required
              ? (val) {
                  final trimmed = val?.trim() ?? '';
                  if (trimmed.isEmpty) {
                    return '${AppLanguage.text(context, 'Required')}: $label';
                  }
                  if (field.type == AuditionFieldType.email &&
                      !RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(trimmed)) {
                    return AppLanguage.text(
                      context,
                      'Enter a valid email address',
                    );
                  }
                  return null;
                }
              : null,
        );
    }
  }
}
