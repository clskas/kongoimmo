import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_client.dart';
import '../theme/app_colors.dart';
import 'login/login_screen.dart';

class EscrowScreen extends StatefulWidget {
  const EscrowScreen({super.key});

  @override
  State<EscrowScreen> createState() => _EscrowScreenState();
}

class _EscrowScreenState extends State<EscrowScreen> {
  final _api = ApiClient();
  int _step = 0;
  String? _txId;
  List<dynamic> _transactions = [];
  bool _loading = true;
  bool _submitting = false;

  static const _steps = [
    ('Accord des parties', 'Termes validés'),
    ('Paiement Mobile Money', 'M-Pesa · Airtel · Orange Money'),
    ('Séquestre 48h', 'KongoImmo conserve les fonds'),
    ('Confirmation remise clés', 'Locataire confirme'),
    ('Libération des fonds', 'Propriétaire reçoit (−2.5%)'),
  ];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final auth = context.read<AuthProvider>();
    if (!auth.isAuthenticated) { setState(() => _loading = false); return; }
    try {
      final txs = await _api.getEscrowTransactions();
      if (!mounted) return;
      setState(() {
        _transactions = txs;
        if (txs.isNotEmpty) {
          final active = txs.firstWhere((t) => t['current_step'] < 5, orElse: () => txs.first);
          _step = (active['current_step'] as int? ?? 1) - 1;
          _txId = active['id'] as String?;
        }
        _loading = false;
      });
    } catch (_) { if (mounted) setState(() => _loading = false); }
  }

  Future<void> _create() async {
    setState(() => _submitting = true);
    try {
      final tx = await _api.createEscrowTransaction({
        'propertyId': 'c0000000-0000-4000-8000-000000000001',
        'payeeId': 'a0000000-0000-4000-8000-000000000001',
        'amountUsd': 1200,
      });
      if (!mounted) return;
      setState(() { _txId = tx['id'] as String?; _step = 0; _transactions.add(tx); });
    } catch (_) { if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Erreur lors de la création'))); }
    setState(() => _submitting = false);
  }

  Future<void> _advance() async {
    if (_txId == null) return;
    setState(() => _submitting = true);
    try {
      final tx = await _api.advanceEscrow(_txId!);
      if (!mounted) return;
      setState(() {
        _step = (tx['current_step'] as int? ?? 1) - 1;
        _transactions = _transactions.map((t) => t['id'] == tx['id'] ? {...t, ...tx} : t).toList();
      });
    } catch (_) { if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Erreur'))); }
    setState(() => _submitting = false);
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();

    if (!auth.isAuthenticated) {
      return Scaffold(
        appBar: AppBar(title: const Text('Paiement sécurisé')),
        body: Center(child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
          const Text('Connectez-vous pour utiliser l\'escrow.', style: TextStyle(fontSize: 12, color: Colors.grey)),
          const SizedBox(height: 12),
          ElevatedButton(onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const LoginScreen())), child: const Text('Se connecter')),
        ])),
      );
    }

    return Scaffold(
      appBar: AppBar(title: const Text('Paiement sécurisé')),
      body: _loading
        ? const Center(child: CircularProgressIndicator(color: AppColors.gold))
        : ListView(
            padding: const EdgeInsets.all(12),
            children: [
              if (_txId != null) Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(color: AppColors.cream, border: Border.all(color: AppColors.gold), borderRadius: BorderRadius.circular(11)),
                child: Row(children: [
                  const Text('🔒', style: TextStyle(fontSize: 22)),
                  const SizedBox(width: 9),
                  Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    const Text('Transaction en cours', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: AppColors.gold)),
                    Text('Étape ${_step + 1}/5', style: const TextStyle(fontSize: 10, color: Colors.grey)),
                  ])),
                ]),
              ),
              const SizedBox(height: 10),
              Text('ÉTAPES', style: TextStyle(fontSize: 9, fontWeight: FontWeight.w700, letterSpacing: 1, color: AppColors.gold)),
              ...List.generate(_steps.length, (i) {
                final done = _step > i;
                final current = _step == i;
                return Padding(
                  padding: const EdgeInsets.symmetric(vertical: 7),
                  child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    CircleAvatar(radius: 13,
                      backgroundColor: done ? AppColors.forest : current ? AppColors.gold : Colors.grey.shade300,
                      child: Text(done ? '✓' : '${i + 1}', style: const TextStyle(fontSize: 10, color: Colors.white, fontWeight: FontWeight.w700)),
                    ),
                    const SizedBox(width: 10),
                    Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(_steps[i].$1, style: TextStyle(fontSize: 10, fontWeight: FontWeight.w600, color: done ? AppColors.forest : current ? AppColors.ink : Colors.grey)),
                      Text(_steps[i].$2, style: const TextStyle(fontSize: 9, color: Colors.grey)),
                    ])),
                    if (done) const Icon(Icons.check, color: AppColors.forest, size: 16),
                  ]),
                );
              }),
              const SizedBox(height: 10),
              if (_txId == null)
                ElevatedButton(onPressed: _create, child: const Text('Démarrer une transaction'))
              else if (_step < 4)
                ElevatedButton(onPressed: _advance, child: Text(_submitting ? '...' : _step == 0 ? 'Accepter' : _step == 1 ? 'Payer' : 'Continuer'))
              else
                Container(padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(color: AppColors.successBg, borderRadius: BorderRadius.circular(10)),
                  child: const Column(children: [
                    Text('✅', style: TextStyle(fontSize: 22)),
                    Text('Transaction complète !', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: AppColors.forest)),
                  ]),
                ),
              if (_transactions.length > 1) ...[
                const SizedBox(height: 16),
                Text('HISTORIQUE', style: TextStyle(fontSize: 9, fontWeight: FontWeight.w700, letterSpacing: 1, color: AppColors.gold)),
                ..._transactions.map((tx) => ListTile(
                  dense: true, leading: const Icon(Icons.receipt, size: 18),
                  title: Text(tx['property_title'] ?? 'Transaction', style: const TextStyle(fontSize: 11)),
                  subtitle: Text(tx['status'] ?? '', style: const TextStyle(fontSize: 9)),
                  onTap: () { setState(() { _txId = tx['id'] as String?; _step = ((tx['current_step'] as int? ?? 1) - 1); }); },
                )),
              ],
            ],
          ),
    );
  }
}
