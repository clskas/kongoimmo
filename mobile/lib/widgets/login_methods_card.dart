import 'dart:async';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../theme/app_colors.dart';

/// « Méthodes de connexion » : téléphone (SMS) et e-mail liés au compte.
/// Lier / modifier ouvre une feuille : saisie → code reçu → confirmation.
class LoginMethodsCard extends StatelessWidget {
  const LoginMethodsCard({super.key, required this.phone, required this.email, this.onLinked});

  final String? phone;
  final String? email;
  final VoidCallback? onLinked;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        border: Border.all(color: AppColors.sand),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Méthodes de connexion',
              style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
          const SizedBox(height: 2),
          const Text("Liez votre numéro et votre e-mail pour vous connecter avec l'un ou l'autre.",
              style: TextStyle(fontSize: 11, color: Colors.grey)),
          const SizedBox(height: 6),
          _row(context, isPhone: true, value: phone),
          const Divider(height: 1, color: AppColors.sand),
          _row(context, isPhone: false, value: email),
        ],
      ),
    );
  }

  Widget _row(BuildContext context, {required bool isPhone, required String? value}) {
    final linked = value != null && value.isNotEmpty;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        children: [
          Icon(isPhone ? Icons.sms_outlined : Icons.alternate_email, size: 20, color: AppColors.earth),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(isPhone ? 'Téléphone (SMS)' : 'E-mail',
                    style: const TextStyle(fontSize: 11, color: Colors.grey)),
                Row(
                  children: [
                    Flexible(
                      child: Text(linked ? value : 'Non lié',
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(fontSize: 13, color: linked ? AppColors.ink : Colors.grey)),
                    ),
                    if (linked) ...[
                      const SizedBox(width: 6),
                      const Icon(Icons.verified, size: 14, color: AppColors.forest),
                    ],
                  ],
                ),
              ],
            ),
          ),
          OutlinedButton(
            style: OutlinedButton.styleFrom(
              foregroundColor: AppColors.gold,
              side: const BorderSide(color: AppColors.gold),
              visualDensity: VisualDensity.compact,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
            ),
            onPressed: () async {
              final ok = await showModalBottomSheet<bool>(
                context: context,
                isScrollControlled: true,
                showDragHandle: true,
                builder: (_) => _LinkSheet(isPhone: isPhone),
              );
              if (ok == true) onLinked?.call();
            },
            child: Text(linked ? 'Modifier' : 'Lier'),
          ),
        ],
      ),
    );
  }
}

class _LinkSheet extends StatefulWidget {
  const _LinkSheet({required this.isPhone});
  final bool isPhone;

  @override
  State<_LinkSheet> createState() => _LinkSheetState();
}

class _LinkSheetState extends State<_LinkSheet> {
  late final _valueCtrl = TextEditingController(text: widget.isPhone ? '+243' : '');
  final _codeCtrl = TextEditingController();
  bool _codeSent = false;
  bool _loading = false;
  String? _mock;
  String? _error;
  int _resendIn = 0;
  Timer? _timer;

  @override
  void dispose() {
    _timer?.cancel();
    _valueCtrl.dispose();
    _codeCtrl.dispose();
    super.dispose();
  }

  Map<String, String> get _target => widget.isPhone
      ? AuthProvider.target(phone: _valueCtrl.text)
      : AuthProvider.target(email: _valueCtrl.text);

  Future<void> _send() async {
    setState(() { _loading = true; _error = null; });
    try {
      final res = await context.read<AuthProvider>().requestLink(_target);
      if (!mounted) return;
      if (res['alreadyLinked'] == true) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(res['message'] as String)));
        Navigator.pop(context, false);
        return;
      }
      setState(() { _codeSent = true; _mock = res['mock'] as String?; });
      _timer?.cancel();
      setState(() => _resendIn = 45);
      _timer = Timer.periodic(const Duration(seconds: 1), (t) {
        if (!mounted) return t.cancel();
        setState(() => _resendIn--);
        if (_resendIn <= 0) t.cancel();
      });
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _confirm() async {
    setState(() { _loading = true; _error = null; });
    try {
      final msg = await context.read<AuthProvider>().verifyLink(_target, _codeCtrl.text.trim());
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg), backgroundColor: AppColors.forest));
      Navigator.pop(context, true);
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final border = OutlineInputBorder(borderRadius: BorderRadius.circular(10));
    return Padding(
      padding: EdgeInsets.fromLTRB(20, 0, 20, 20 + MediaQuery.viewInsetsOf(context).bottom),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(widget.isPhone ? 'Lier un numéro de téléphone' : 'Lier une adresse e-mail',
              style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
          const SizedBox(height: 4),
          Text(
            widget.isPhone
                ? 'Un code vous sera envoyé par SMS pour confirmer ce numéro.'
                : 'Un code vous sera envoyé par e-mail pour confirmer cette adresse.',
            style: const TextStyle(fontSize: 12, color: Colors.grey),
          ),
          const SizedBox(height: 16),
          TextField(
            controller: _valueCtrl,
            enabled: !_codeSent,
            keyboardType: widget.isPhone ? TextInputType.phone : TextInputType.emailAddress,
            autocorrect: false,
            decoration: InputDecoration(
              labelText: widget.isPhone ? 'Numéro de téléphone' : 'Adresse e-mail',
              prefixIcon: Icon(widget.isPhone ? Icons.phone_outlined : Icons.mail_outline),
              border: border,
            ),
          ),
          if (_codeSent) ...[
            const SizedBox(height: 12),
            if (_mock != null)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Text('Code dev : $_mock', style: const TextStyle(color: AppColors.earth, fontSize: 12)),
              ),
            TextField(
              controller: _codeCtrl,
              autofocus: true,
              keyboardType: TextInputType.number,
              autofillHints: const [AutofillHints.oneTimeCode],
              maxLength: 6,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700, letterSpacing: 10),
              decoration: InputDecoration(labelText: 'Code à 6 chiffres', counterText: '', border: border),
              onChanged: (_) => setState(() {}),
            ),
          ],
          if (_error != null) ...[
            const SizedBox(height: 8),
            Text(_error!, style: const TextStyle(color: AppColors.alert, fontSize: 12)),
          ],
          const SizedBox(height: 16),
          SizedBox(
            height: 48,
            child: ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.gold,
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
              ),
              onPressed: _loading
                  ? null
                  : !_codeSent
                      ? _send
                      : _codeCtrl.text.length == 6
                          ? _confirm
                          : null,
              child: Text(_loading ? 'Patientez…' : _codeSent ? 'Confirmer' : 'Envoyer le code'),
            ),
          ),
          if (_codeSent)
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                TextButton(
                  onPressed: () => setState(() { _codeSent = false; _codeCtrl.clear(); _mock = null; }),
                  child: const Text('Modifier'),
                ),
                TextButton(
                  onPressed: _resendIn > 0 || _loading ? null : _send,
                  child: Text(_resendIn > 0 ? 'Renvoyer (${_resendIn}s)' : 'Renvoyer le code'),
                ),
              ],
            ),
        ],
      ),
    );
  }
}
