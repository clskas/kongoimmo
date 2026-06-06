import 'package:flutter/material.dart';

import '../services/api_client.dart';
import '../theme/app_colors.dart';
import '../theme/trust_badge.dart';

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
    setState(() {
      _trustLevel = verification?.trustLevel ?? 0;
      _loading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final levels = [
      ('Niveau 0 — Inscription', 'Compte créé', BadgeVariant.danger, 0),
      ('Niveau 1 — Identité confirmée', 'CNI + selfie validés par agent', BadgeVariant.info, 1),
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
                Text(
                  'VOTRE NIVEAU DE VÉRIFICATION',
                  style: TextStyle(
                    fontSize: 9,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 1,
                    color: AppColors.gold,
                  ),
                ),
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
                    child: Row(
                      children: [
                        Icon(
                          done ? Icons.check_circle : Icons.circle_outlined,
                          color: done ? AppColors.forest : Colors.grey,
                          size: 19,
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                l.$1,
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w600,
                                  color: done ? AppColors.forest : AppColors.ink,
                                ),
                              ),
                              Text(l.$2, style: const TextStyle(fontSize: 9, color: Colors.grey)),
                            ],
                          ),
                        ),
                        TrustBadge(label: done ? '✓ Obtenu' : 'À faire', variant: l.$3),
                      ],
                    ),
                  );
                }),
                if (_trustLevel < 3)
                  Text(
                    'Connectez-vous via OTP pour synchroniser votre niveau de confiance.',
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 9, color: Colors.grey.shade600),
                  )
                else
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: AppColors.successBg,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Column(
                      children: [
                        Text('🥇', style: TextStyle(fontSize: 20)),
                        Text(
                          'Niveau maximum atteint !',
                          style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: AppColors.forest),
                        ),
                        Text('Agence partenaire KongoImmo', style: TextStyle(fontSize: 9, color: Colors.grey)),
                      ],
                    ),
                  ),
                const SizedBox(height: 12),
                Text(
                  'SIGNALEMENT',
                  style: TextStyle(fontSize: 9, fontWeight: FontWeight.w700, color: AppColors.alert),
                ),
                const SizedBox(height: 6),
                OutlinedButton(
                  onPressed: () {},
                  style: OutlinedButton.styleFrom(
                    foregroundColor: AppColors.alert,
                    backgroundColor: AppColors.dangerBg,
                    side: const BorderSide(color: AppColors.alert),
                  ),
                  child: const Text('⚠ Signaler une annonce suspecte'),
                ),
              ],
            ),
    );
  }
}
