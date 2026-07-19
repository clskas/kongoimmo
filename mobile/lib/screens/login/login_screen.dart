import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../providers/auth_provider.dart';
import '../../theme/app_colors.dart';
import '../../widgets/kongo_logo.dart';
import '../main_shell.dart';
import '../pin/pin_screen.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _phoneCtrl = TextEditingController(text: '+243');
  final _codeCtrl = TextEditingController();
  bool _showCode = false;
  String? _mockCode;
  String? _error;

  @override
  void dispose() {
    _phoneCtrl.dispose();
    _codeCtrl.dispose();
    super.dispose();
  }

  Future<void> _requestOtp() async {
    setState(() { _error = null; });
    try {
      final auth = context.read<AuthProvider>();
      _mockCode = await auth.requestOtp(_phoneCtrl.text.trim());
      if (!mounted) return;
      setState(() { _showCode = true; });
    } catch (e) {
      if (!mounted) return;
      setState(() { _error = 'Erreur de connexion'; });
    }
  }

  Future<void> _verifyOtp() async {
    setState(() { _error = null; });
    try {
      final auth = context.read<AuthProvider>();
      await auth.verifyOtp(_phoneCtrl.text.trim(), _codeCtrl.text.trim());
      if (!mounted) return;
      if (auth.needsPinSetup) {
        Navigator.of(context).pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const PinScreen(mode: PinMode.setup)),
          (_) => false,
        );
      } else {
        Navigator.of(context).pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const MainShell()),
          (_) => false,
        );
      }
    } catch (e) {
      if (!mounted) return;
      setState(() { _error = 'Code invalide'; });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Connexion')),
      resizeToAvoidBottomInset: true,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Column(
            children: [
              const SizedBox(height: 40),
              const KongoLogo(size: 64),
              const SizedBox(height: 16),
              const Text('Connectez-vous', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w700)),
              const SizedBox(height: 24),
              TextField(
                controller: _phoneCtrl,
                keyboardType: TextInputType.phone,
                decoration: InputDecoration(
                  labelText: 'Numéro de téléphone',
                  hintText: '+243XXXXXXXXX',
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                  enabled: !_showCode,
                ),
              ),
              const SizedBox(height: 12),
              if (_showCode) TextField(
                controller: _codeCtrl,
                keyboardType: TextInputType.number,
                maxLength: 6,
                decoration: InputDecoration(
                  labelText: 'Code OTP',
                  hintText: '123456',
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                  suffixText: _mockCode != null ? 'Code: $_mockCode' : null,
                ),
              ),
              if (_error != null) Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Text(_error!, style: const TextStyle(color: AppColors.alert, fontSize: 12)),
              ),
              const SizedBox(height: 16),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: _showCode ? _verifyOtp : _requestOtp,
                  child: Text(_showCode ? 'Vérifier le code' : 'Recevoir le code'),
                ),
              ),
              if (_showCode) TextButton(
                onPressed: () => setState(() { _showCode = false; _mockCode = null; _codeCtrl.clear(); }),
                child: const Text('Modifier le numéro'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
