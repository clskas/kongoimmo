import 'package:flutter/material.dart';
import '../theme/app_colors.dart';
import '../theme/trust_badge.dart';

class GestionScreen extends StatelessWidget {
  const GestionScreen({super.key});

  @override
  Widget build(BuildContext context) {
    const stats = [
      ('2 650 \$', 'Revenus du mois', AppColors.forest),
      ('650 \$', 'En attente', AppColors.gold),
      ('100%', 'Taux occupation', AppColors.forest),
      ('0', 'Biens vacants', AppColors.info),
    ];

    const biens = [
      ('🏠', 'Villa F4 — Gombe', 'Marie N.', '1 200 \$', true),
      ('🏢', 'Appart F3 — Ngaliema', 'Paul K.', '650 \$', false),
      ('🏘', 'Maison F5 — Limete', 'Anne M.', '800 \$', true),
    ];

    return Scaffold(
      appBar: AppBar(title: const Text('Mes 3 biens')),
      body: ListView(
        padding: const EdgeInsets.all(12),
        children: [
          GridView.count(
            crossAxisCount: 2,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            mainAxisSpacing: 8,
            crossAxisSpacing: 8,
            childAspectRatio: 1.6,
            children: stats.map((s) => Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(color: const Color(0xFFF8F4EE), borderRadius: BorderRadius.circular(9)),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(s.$1, style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: s.$3)),
                    Text(s.$2, style: const TextStyle(fontSize: 8, color: Colors.grey)),
                  ]),
                )).toList(),
          ),
          const SizedBox(height: 10),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('MES BIENS', style: TextStyle(fontSize: 9, fontWeight: FontWeight.w700, letterSpacing: 1, color: AppColors.gold)),
                ...biens.map((b) => Padding(
                      padding: const EdgeInsets.symmetric(vertical: 7),
                      child: Row(children: [
                        Container(width: 34, height: 34, alignment: Alignment.center, decoration: BoxDecoration(color: AppColors.cream, borderRadius: BorderRadius.circular(8)), child: Text(b.$1)),
                        const SizedBox(width: 8),
                        Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Text(b.$2, style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w600)),
                          Text('${b.$3} · ${b.$4}/mois', style: const TextStyle(fontSize: 9, color: Colors.grey)),
                        ])),
                        TrustBadge(label: b.$5 ? '✓ Payé' : 'En retard', variant: b.$5 ? BadgeVariant.success : BadgeVariant.danger),
                      ]),
                    )),
              ]),
            ),
          ),
          const SizedBox(height: 10),
          ElevatedButton(onPressed: () {}, child: const Text('📄 Rapport mensuel PDF')),
          const SizedBox(height: 8),
          OutlinedButton(onPressed: () {}, child: const Text('➕ Ajouter un bien')),
        ],
      ),
    );
  }
}
