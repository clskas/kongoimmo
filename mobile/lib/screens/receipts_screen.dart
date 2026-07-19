import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_client.dart';
import '../theme/app_colors.dart';
import '../widgets/api_error_view.dart';
import 'login/login_screen.dart';

class ReceiptsScreen extends StatefulWidget {
  const ReceiptsScreen({super.key});

  @override
  State<ReceiptsScreen> createState() => _ReceiptsScreenState();
}

class _ReceiptsScreenState extends State<ReceiptsScreen> {
  final _api = ApiClient();
  List<dynamic> _receipts = [];
  bool _loading = true;
  String? _error;
  bool _showForm = false;
  final _contractCtrl = TextEditingController();
  final _amountCtrl = TextEditingController();
  final String _month = '${DateTime.now().year}-${DateTime.now().month.toString().padLeft(2, '0')}';

  @override
  void initState() { super.initState(); _load(); }

  @override
  void dispose() { _contractCtrl.dispose(); _amountCtrl.dispose(); super.dispose(); }

  Future<void> _load() async {
    final auth = context.read<AuthProvider>();
    if (!auth.isAuthenticated) { setState(() => _loading = false); return; }
    setState(() => _loading = true);
    try { _receipts = await _api.getReceipts(); setState(() => _loading = false); }
    on ApiException catch (e) { setState(() { _error = e.message; _loading = false; }); }
    catch (_) { setState(() { _error = 'Erreur'; _loading = false; }); }
  }

  Future<void> _create() async {
    if (_contractCtrl.text.isEmpty || _amountCtrl.text.isEmpty) return;
    try { await _api.createReceipt({'contractId': _contractCtrl.text, 'month': _month, 'amountUsd': double.parse(_amountCtrl.text)});
      _contractCtrl.clear(); _amountCtrl.clear(); setState(() => _showForm = false); await _load(); }
    catch (e) { if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e'), backgroundColor: AppColors.alert)); }
  }

  String _formatMonth(String m) {
    final parts = m.split('-');
    if (parts.length != 2) return m;
    final months = ['', 'Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
    final monthIdx = int.tryParse(parts[1]) ?? 0;
    return '${months[monthIdx]} ${parts[0]}';
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    if (!auth.isAuthenticated) {
      return Scaffold(
        appBar: AppBar(title: const Text('Quittances')),
        body: Center(child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
          const Text('Connectez-vous.', style: TextStyle(color: Colors.grey)),
          const SizedBox(height: 12),
          ElevatedButton(onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const LoginScreen())), child: const Text('Se connecter')),
        ])),
      );
    }

    return Scaffold(
      appBar: AppBar(title: const Text('Quittances de loyer')),
      body: _loading ? const Center(child: CircularProgressIndicator(color: AppColors.gold))
        : _error != null ? ApiErrorView(message: _error!, onRetry: _load)
        : RefreshIndicator(
            onRefresh: _load,
            child: ListView(
              padding: const EdgeInsets.all(12),
              children: [
                ElevatedButton.icon(onPressed: () => setState(() => _showForm = !_showForm),
                  icon: const Icon(Icons.add, size: 16), label: const Text('Nouvelle quittance')),
                if (_showForm) ...[
                  const SizedBox(height: 8),
                  Card(child: Padding(padding: const EdgeInsets.all(12), child: Column(children: [
                    TextField(controller: _contractCtrl, decoration: const InputDecoration(labelText: 'ID du contrat *', border: OutlineInputBorder()), style: const TextStyle(fontSize: 13)),
                    const SizedBox(height: 8),
                    TextField(controller: _amountCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Montant USD *', border: OutlineInputBorder()), style: const TextStyle(fontSize: 13)),
                    const SizedBox(height: 8),
                    SizedBox(width: double.infinity, child: ElevatedButton(onPressed: _create, child: const Text('Créer la quittance'))),
                  ]))),
                ],
                const SizedBox(height: 12),
                if (_receipts.isEmpty)
                  const Padding(padding: EdgeInsets.all(40), child: Center(child: Text('Aucune quittance.', style: TextStyle(color: Colors.grey))))
                else
                  ..._receipts.map((r) {
                    final rec = r as Map<String, dynamic>;
                    return Card(
                      margin: const EdgeInsets.only(bottom: 6),
                      child: ListTile(
                        leading: Text(rec['emoji'] ?? '🏠', style: const TextStyle(fontSize: 24)),
                        title: Text(rec['property_title'] ?? '', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                        subtitle: Text('${_formatMonth(rec['month'])} · \$${(rec['amount_usd'] as num?)?.toStringAsFixed(0)}', style: const TextStyle(fontSize: 10)),
                        trailing: const Icon(Icons.download, size: 16, color: AppColors.gold),
                      ),
                    );
                  }),
              ],
            ),
          ),
    );
  }
}
