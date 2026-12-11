import 'dart:async';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../config/api_config.dart';
import '../../providers/auth_provider.dart';
import '../../theme/app_colors.dart';
import '../../widgets/kongo_logo.dart';
import '../main_shell.dart';
import '../pin/pin_screen.dart';

enum _Method { phone, email }

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  static const _resendDelay = 45;

  final _phoneCtrl = TextEditingController(text: '+243');
  final _emailCtrl = TextEditingController();
  final _codeCtrl = TextEditingController();
  _Method _method = _Method.phone;
  bool _showCode = false;
  bool _accepted = false;
  bool _loading = false;
  String? _mockCode;
  String? _error;
  int _resendIn = 0;
  Timer? _timer;

  @override
  void dispose() {
    _timer?.cancel();
    _phoneCtrl.dispose();
    _emailCtrl.dispose();
    _codeCtrl.dispose();
    super.dispose();
  }

  Map<String, String> get _target => _method == _Method.email
      ? AuthProvider.target(email: _emailCtrl.text)
      : AuthProvider.target(phone: _phoneCtrl.text);

  String get _destination => _method == _Method.email ? _emailCtrl.text.trim() : _phoneCtrl.text.trim();

  void _startTimer() {
    _timer?.cancel();
    setState(() => _resendIn = _resendDelay);
    _timer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (!mounted) return t.cancel();
      setState(() => _resendIn--);
      if (_resendIn <= 0) t.cancel();
    });
  }

  Future<void> _requestOtp() async {
    setState(() { _error = null; _loading = true; });
    try {
      final mock = await context.read<AuthProvider>().requestOtp(_target);
      if (!mounted) return;
      setState(() { _mockCode = mock; _showCode = true; _codeCtrl.clear(); });
      _startTimer();
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e is AuthException ? e.message : 'Impossible de joindre le serveur');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _verifyOtp() async {
    setState(() { _error = null; _loading = true; });
    try {
      final auth = context.read<AuthProvider>();
      await auth.verifyOtp(_target, _codeCtrl.text.trim());
      if (!mounted) return;
      Navigator.of(context).pushAndRemoveUntil(
        MaterialPageRoute(
          builder: (_) => auth.needsPinSetup ? const PinScreen(mode: PinMode.setup) : const MainShell(),
        ),
        (_) => false,
      );
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e is AuthException ? e.message : 'Code invalide');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  InputDecoration _decoration({required String hint, required IconData icon}) => InputDecoration(
        hintText: hint,
        hintStyle: const TextStyle(color: Colors.white38),
        prefixIcon: Icon(icon, color: Colors.white54, size: 20),
        filled: true,
        fillColor: Colors.white.withValues(alpha: 0.06),
        counterText: '',
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: Colors.white.withValues(alpha: 0.15)),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: AppColors.gold, width: 1.5),
        ),
      );

  @override
  Widget build(BuildContext context) {
    final viewInsets = MediaQuery.viewInsetsOf(context);
    return Scaffold(
      backgroundColor: AppColors.ink,
      resizeToAvoidBottomInset: true,
      body: SafeArea(
        child: LayoutBuilder(
          builder: (context, constraints) {
            final hPad = constraints.maxWidth < 360 ? 20.0 : 32.0;
            return SingleChildScrollView(
              padding: EdgeInsets.fromLTRB(hPad, 24, hPad, 24 + viewInsets.bottom),
              keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
              child: ConstrainedBox(
                constraints: BoxConstraints(
                  minHeight: (constraints.maxHeight - viewInsets.bottom - 48).clamp(0.0, double.infinity),
                ),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const KongoLogo(size: 84),
                    const SizedBox(height: 20),
                    const Text(
                      'KongoImmo',
                      style: TextStyle(color: Colors.white, fontSize: 28, fontWeight: FontWeight.w800),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      _showCode
                          ? 'Entrez le code envoyé à\n$_destination'
                          : 'Connectez-vous avec votre numéro ou votre e-mail',
                      textAlign: TextAlign.center,
                      style: const TextStyle(color: Colors.white60, fontSize: 13),
                    ),
                    const SizedBox(height: 32),
                    AnimatedSwitcher(
                      duration: const Duration(milliseconds: 240),
                      child: KeyedSubtree(
                        key: ValueKey(_showCode),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: _showCode ? _codeFields() : _identifierFields(),
                        ),
                      ),
                    ),
                    if (_error != null) ...[
                      const SizedBox(height: 14),
                      Text(
                        _error!,
                        textAlign: TextAlign.center,
                        style: const TextStyle(color: Color(0xFFFF8A80), fontSize: 12),
                      ),
                    ],
                  ],
                ),
              ),
            );
          },
        ),
      ),
    );
  }

  List<Widget> _identifierFields() {
    return [
      Container(
        padding: const EdgeInsets.all(4),
        decoration: BoxDecoration(
          color: Colors.white.withValues(alpha: 0.06),
          borderRadius: BorderRadius.circular(12),
        ),
        child: Row(
          children: [
            for (final m in _Method.values)
              Expanded(
                child: GestureDetector(
                  onTap: () => setState(() { _method = m; _error = null; }),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 180),
                    padding: const EdgeInsets.symmetric(vertical: 10),
                    decoration: BoxDecoration(
                      color: _method == m ? AppColors.gold : Colors.transparent,
                      borderRadius: BorderRadius.circular(9),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(
                          m == _Method.phone ? Icons.sms_outlined : Icons.alternate_email,
                          size: 16,
                          color: _method == m ? Colors.white : Colors.white60,
                        ),
                        const SizedBox(width: 6),
                        Text(
                          m == _Method.phone ? 'Téléphone' : 'E-mail',
                          style: TextStyle(
                            color: _method == m ? Colors.white : Colors.white60,
                            fontWeight: FontWeight.w600,
                            fontSize: 13,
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
      const SizedBox(height: 16),
      if (_method == _Method.phone)
        TextField(
          controller: _phoneCtrl,
          keyboardType: TextInputType.phone,
          autofillHints: const [AutofillHints.telephoneNumber],
          style: const TextStyle(color: Colors.white),
          decoration: _decoration(hint: '+243 XX XXX XXXX', icon: Icons.phone_outlined),
        )
      else
        TextField(
          controller: _emailCtrl,
          keyboardType: TextInputType.emailAddress,
          autofillHints: const [AutofillHints.email],
          autocorrect: false,
          style: const TextStyle(color: Colors.white),
          decoration: _decoration(hint: 'nom@exemple.com', icon: Icons.mail_outline),
        ),
      const SizedBox(height: 8),
      Align(
        alignment: Alignment.centerLeft,
        child: Text(
          _method == _Method.phone
              ? 'Vous recevrez un code à 6 chiffres par SMS.'
              : 'Vous recevrez un code à 6 chiffres par e-mail.',
          style: const TextStyle(color: Colors.white38, fontSize: 11),
        ),
      ),
      const SizedBox(height: 14),
      Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 24,
            height: 24,
            child: Checkbox(
              value: _accepted,
              onChanged: (v) => setState(() => _accepted = v ?? false),
              activeColor: AppColors.gold,
              side: const BorderSide(color: Colors.white38),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Wrap(
              children: [
                const Text("J'accepte les conditions d'utilisation et la ",
                    style: TextStyle(color: Colors.white60, fontSize: 12)),
                GestureDetector(
                  onTap: () => launchUrl(Uri.parse(ApiConfig.privacyUrl), mode: LaunchMode.externalApplication),
                  child: const Text(
                    'politique de confidentialité',
                    style: TextStyle(color: AppColors.gold, fontSize: 12, decoration: TextDecoration.underline),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      const SizedBox(height: 20),
      _primaryButton(
        label: 'Recevoir le code',
        onPressed: _loading || !_accepted ? null : _requestOtp,
      ),
      const SizedBox(height: 14),
      Text(
        'Une fois connecté, liez votre ${_method == _Method.phone ? 'e-mail' : 'numéro'} '
        'dans le Profil pour vous connecter des deux façons.',
        textAlign: TextAlign.center,
        style: const TextStyle(color: Colors.white38, fontSize: 11),
      ),
    ];
  }

  List<Widget> _codeFields() {
    return [
      if (_mockCode != null)
        Container(
          width: double.infinity,
          margin: const EdgeInsets.only(bottom: 14),
          padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(color: AppColors.cream, borderRadius: BorderRadius.circular(10)),
          child: Text('Code dev : $_mockCode', style: const TextStyle(color: AppColors.earth, fontSize: 12)),
        ),
      TextField(
        controller: _codeCtrl,
        keyboardType: TextInputType.number,
        autofillHints: const [AutofillHints.oneTimeCode],
        maxLength: 6,
        autofocus: true,
        textAlign: TextAlign.center,
        style: const TextStyle(color: Colors.white, fontSize: 26, fontWeight: FontWeight.w700, letterSpacing: 12),
        decoration: _decoration(hint: '······', icon: Icons.lock_outline),
        onChanged: (v) {
          setState(() {});
          if (v.length == 6 && !_loading) _verifyOtp();
        },
      ),
      const SizedBox(height: 20),
      _primaryButton(
        label: 'Se connecter',
        onPressed: _loading || _codeCtrl.text.length < 6 ? null : _verifyOtp,
      ),
      const SizedBox(height: 8),
      Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          TextButton(
            onPressed: () => setState(() { _showCode = false; _mockCode = null; _error = null; }),
            child: Text(
              _method == _Method.phone ? '← Changer de numéro' : "← Changer d'adresse",
              style: const TextStyle(color: Colors.white60),
            ),
          ),
          TextButton(
            onPressed: _resendIn > 0 || _loading ? null : _requestOtp,
            child: Text(
              _resendIn > 0 ? 'Renvoyer (${_resendIn}s)' : 'Renvoyer le code',
              style: TextStyle(color: _resendIn > 0 ? Colors.white30 : AppColors.gold, fontWeight: FontWeight.w600),
            ),
          ),
        ],
      ),
    ];
  }

  Widget _primaryButton({required String label, required VoidCallback? onPressed}) {
    return SizedBox(
      width: double.infinity,
      height: 50,
      child: ElevatedButton(
        style: ElevatedButton.styleFrom(
          backgroundColor: AppColors.gold,
          foregroundColor: Colors.white,
          disabledBackgroundColor: AppColors.gold.withValues(alpha: 0.35),
          disabledForegroundColor: Colors.white60,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          textStyle: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
        ),
        onPressed: onPressed,
        child: _loading
            ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
            : Text(label),
      ),
    );
  }
}
