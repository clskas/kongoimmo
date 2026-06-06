import 'package:flutter/material.dart';
import '../theme/app_colors.dart';

class EscrowScreen extends StatefulWidget {
  const EscrowScreen({super.key});

  @override
  State<EscrowScreen> createState() => _EscrowScreenState();
}

class _EscrowScreenState extends State<EscrowScreen> {
  int _step = 0;

  static const _steps = [
    ('Accord des parties', 'Termes validés dans l\'app'),
    ('Paiement Mobile Money', 'M-Pesa · Airtel · Orange Money'),
    ('Séquestre 48h', 'KongoImmo conserve les fonds'),
    ('Confirmation remise clés', 'Locataire confirme l\'accès au bien'),
    ('Libération des fonds', 'Propriétaire reçoit le loyer (−2.5%)'),
  ];

  static const _actions = [
    'Démarrer la transaction',
    'Payer via M-Pesa →',
    'Confirmer séquestre →',
    'Confirmer réception clés →',
    'Libérer les fonds →',
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Système Escrow KongoImmo')),
      body: ListView(
        padding: const EdgeInsets.all(12),
        children: [
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(color: AppColors.cream, border: Border.all(color: AppColors.gold), borderRadius: BorderRadius.circular(11)),
            child: const Row(children: [
              Text('🔒', style: TextStyle(fontSize: 22)),
              SizedBox(width: 9),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('Villa F4 — Gombe', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: AppColors.gold)),
                Text('Loyer : 1 200 \$ · Jean K.', style: TextStyle(fontSize: 10, color: Colors.grey)),
              ])),
            ]),
          ),
          const SizedBox(height: 10),
          Text('ÉTAPES DE LA TRANSACTION', style: TextStyle(fontSize: 9, fontWeight: FontWeight.w700, letterSpacing: 1, color: AppColors.gold)),
          ...List.generate(_steps.length, (i) {
            final done = _step > i;
            final current = _step == i;
            return Padding(
              padding: const EdgeInsets.symmetric(vertical: 7),
              child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                CircleAvatar(
                  radius: 13,
                  backgroundColor: done ? AppColors.forest : current ? AppColors.gold : Colors.grey.shade300,
                  child: Text(done ? '✓' : '${i + 1}', style: const TextStyle(fontSize: 10, color: Colors.white, fontWeight: FontWeight.w700)),
                ),
                const SizedBox(width: 10),
                Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(_steps[i].$1, style: TextStyle(fontSize: 10, fontWeight: FontWeight.w600, color: done ? AppColors.forest : current ? AppColors.ink : Colors.grey)),
                  Text(_steps[i].$2, style: const TextStyle(fontSize: 9, color: Colors.grey)),
                ])),
              ]),
            );
          }),
          if (_step < 5)
            ElevatedButton(onPressed: () => setState(() => _step++), child: Text(_actions[_step]))
          else
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(color: AppColors.successBg, borderRadius: BorderRadius.circular(10)),
              child: const Column(children: [
                Text('✅', style: TextStyle(fontSize: 22)),
                Text('Transaction complète !', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: AppColors.forest)),
                Text('Quittance PDF envoyée par SMS', style: TextStyle(fontSize: 9, color: Colors.grey)),
              ]),
            ),
          if (_step > 0)
            TextButton(onPressed: () => setState(() => _step = 0), child: const Text('↺ Recommencer la démo')),
        ],
      ),
    );
  }
}
