import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../config/api_config.dart';
import '../theme/app_colors.dart';
import '../widgets/kongo_logo.dart';
import 'login/login_screen.dart';
import 'main_shell.dart';
import 'pin/pin_screen.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _route());
  }

  Future<void> _route() async {
    final auth = context.read<AuthProvider>();
    // Attendre fin init
    while (auth.loading) {
      await Future.delayed(const Duration(milliseconds: 50));
      if (!mounted) return;
    }
    if (!mounted) return;

    if (auth.isAuthenticated) {
      if (auth.needsPinSetup) {
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(builder: (_) => const PinScreen(mode: PinMode.setup)),
        );
        return;
      }
      if (auth.needsPinUnlock) {
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(builder: (_) => const PinScreen(mode: PinMode.unlock)),
        );
        return;
      }
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(builder: (_) => const MainShell()),
      );
      return;
    }
    // Non connecté : rester sur splash marketing
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [AppColors.earth, AppColors.gold, Color(0xFFF0A030)],
          ),
        ),
        child: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(28),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Spacer(),
                Container(
                  width: 94,
                  height: 94,
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(26),
                    border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
                  ),
                  child: const Center(child: KongoLogo(size: 56)),
                ),
                const SizedBox(height: 22),
                Text('KongoImmo',
                    style: Theme.of(context)
                        .textTheme
                        .displayLarge
                        ?.copyWith(color: Colors.white, fontSize: 28)),
                const SizedBox(height: 4),
                Text('IMMOBILIER DE CONFIANCE · RDC',
                    style: TextStyle(
                        fontSize: 9,
                        letterSpacing: 3,
                        color: Colors.white.withValues(alpha: 0.45))),
                const SizedBox(height: 32),
                Text(
                  'Trouvez, vérifiez et visitez votre bien immobilier en toute sécurité en RD Congo.',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                      fontSize: 12,
                      height: 1.7,
                      color: Colors.white.withValues(alpha: 0.7)),
                ),
                const Spacer(),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    onPressed: () => Navigator.of(context).pushReplacement(
                      MaterialPageRoute(builder: (_) => const MainShell()),
                    ),
                    child: const Text('🔍 Explorer les biens'),
                  ),
                ),
                const SizedBox(height: 12),
                OutlinedButton(
                  onPressed: () => Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const LoginScreen()),
                  ),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: Colors.white.withValues(alpha: 0.55),
                    side: BorderSide(color: Colors.white.withValues(alpha: 0.2)),
                    minimumSize: const Size(double.infinity, 44),
                  ),
                  child: const Text("J'ai déjà un compte"),
                ),
                if (ApiConfig.paymentsEnabled) ...[
                  const SizedBox(height: 20),
                  Text('🔒 M-Pesa · Airtel Money · Orange Money',
                      style: TextStyle(
                          fontSize: 9, color: Colors.white.withValues(alpha: 0.25))),
                ],
                const SizedBox(height: 16),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
