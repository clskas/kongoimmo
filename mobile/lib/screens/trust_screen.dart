import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_client.dart';
import '../theme/app_colors.dart';
import '../theme/trust_badge.dart';
import 'login/login_screen.dart';

class TrustScreen extends StatefulWidget {
  const TrustScreen({super.key});

  @override
  State<TrustScreen> createState() => _TrustScreenState();
}

class _TrustScreenState extends State<TrustScreen> {
  final _api = ApiClient();
  int _trustLevel = 0;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    final verification = await _api.getUserVerification();
    if (!mounted) return;
    setState(() { _trustLevel = verification?.trustLevel ?? 0; _loading = false; });
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final levels = [
      ('Niveau 0 — Inscription', 'Compte créé', BadgeVariant.danger, 0),
      ('Niveau 1 — Identité confirmée', 'CNI + selfie validés', BadgeVariant.info, 1),
      ('Niveau 2 — Bien certifié', 'Titre foncier + visite terrain', BadgeVariant.success, 2),
      ('Niveau 3 — Agence partenaire', 'Accréditation KongoImmo officielle', BadgeVariant.neutral, 3),
    ];

    return Scaffold(
      appBar: AppBar(title: const Text('Vérification identité & biens')),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: AppColors.gold))
          : ListView(
              padding: const EdgeInsets.all(12),
              children: [
                Text('VOTRE NIVEAU DE VÉRIFICATION', style: TextStyle(fontSize: 9, fontWeight: FontWeight.w700, letterSpacing: 1, color: AppColors.gold)),
                const SizedBox(height: 8),
                ...levels.map((l) {
                  final done = _trustLevel >= l.$4;
                  return Container(
                    margin: const EdgeInsets.only(bottom: 6),
                    padding: const EdgeInsets.all(11),
                    decoration: BoxDecoration(
                      color: done ? AppColors.successBg : Colors.white,
                      border: Border.all(color: done ? AppColors.forest : AppColors.sand),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Row(children: [
                      Icon(done ? Icons.check_circle : Icons.circle_outlined, color: done ? AppColors.forest : Colors.grey, size: 19),
                      const SizedBox(width: 10),
                      Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(l.$1, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: done ? AppColors.forest : AppColors.ink)),
                        Text(l.$2, style: const TextStyle(fontSize: 9, color: Colors.grey)),
                      ])),
                      TrustBadge(label: done ? '✓ Obtenu' : 'À faire', variant: l.$3),
                    ]),
                  );
                }),
                if (!auth.isAuthenticated)
                  Padding(
                    padding: const EdgeInsets.all(12),
                    child: ElevatedButton(
                      onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const LoginScreen())),
                      child: const Text('Connectez-vous pour vérifier'),
                    ),
                  )
                else if (_trustLevel < 3) ...[
                  const SizedBox(height: 8),
                  Container(
                    padding: const EdgeInsets.all(11),
                    decoration: BoxDecoration(color: AppColors.cream, borderRadius: BorderRadius.circular(10)),
                    child: const Text(
                      'La vérification d\'identité et la certification des biens se font avec l\'équipe KongoImmo. '
                      'Leur demande depuis l\'application arrive bientôt.',
                      style: TextStyle(fontSize: 11, height: 1.4),
                    ),
                  ),
                ] else
                  Container(padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(color: AppColors.successBg, borderRadius: BorderRadius.circular(10)),
                    child: const Column(children: [
                      Text('🥇', style: TextStyle(fontSize: 20)),
                      Text('Niveau maximum atteint !', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: AppColors.forest)),
                    ]),
                  ),
                const SizedBox(height: 12),
                Text('SIGNALEMENT', style: TextStyle(fontSize: 9, fontWeight: FontWeight.w700, color: AppColors.alert)),
                const SizedBox(height: 6),
                Container(
                  padding: const EdgeInsets.all(11),
                  decoration: BoxDecoration(
                    color: AppColors.dangerBg,
                    border: Border.all(color: AppColors.alert),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: const Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text('⚠ Une annonce ou un utilisateur vous semble suspect ?',
                        style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: AppColors.alert)),
                    SizedBox(height: 6),
                    Text(
                      '• Annonce : ouvrez-la, touchez ⋮ en haut à droite, puis « Signaler cette annonce ».\n'
                      '• Utilisateur : dans la conversation, touchez ⋮, puis « Signaler » ou « Bloquer cet utilisateur ».\n'
                      'Notre équipe de modération examine chaque signalement.',
                      style: TextStyle(fontSize: 11, height: 1.5),
                    ),
                  ]),
                ),
              ],
            ),
    );
  }
}
