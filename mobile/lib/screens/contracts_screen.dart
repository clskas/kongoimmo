import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_client.dart';
import '../theme/app_colors.dart';
import '../widgets/api_error_view.dart';
import 'login/login_screen.dart';

class ContractsScreen extends StatefulWidget {
  const ContractsScreen({super.key});

  @override
  State<ContractsScreen> createState() => _ContractsScreenState();
}

class _ContractsScreenState extends State<ContractsScreen> with SingleTickerProviderStateMixin {
  final _api = ApiClient();
  late final TabController _tab;
  List<dynamic> _ownerContracts = [];
  List<dynamic> _tenantContracts = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _tab = TabController(length: 2, vsync: this);
    _load();
  }

  @override
  void dispose() {
    _tab.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    final auth = context.read<AuthProvider>();
    if (!auth.isAuthenticated) {
      setState(() => _loading = false);
      return;
    }
    setState(() { _loading = true; _error = null; });
    try {
      final results = await Future.wait([
        _api.getOwnerDashboard().then((d) => (d['contracts'] as List<dynamic>?) ?? <dynamic>[]),
        _api.getMyContracts(),
      ], eagerError: false);
      if (!mounted) return;
      setState(() {
        _ownerContracts = results[0];
        _tenantContracts = results[1];
        _loading = false;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() { _error = e.message; _loading = false; });
    } catch (_) {
      if (mounted) setState(() { _error = 'Erreur inattendue'; _loading = false; });
    }
  }

  Future<void> _sign(String id) async {
    try {
      await _api.signContract(id);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Contrat signé !'), backgroundColor: AppColors.forest));
      _load();
    } on ApiException catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message), backgroundColor: AppColors.alert));
    }
  }

  void _showDetail(Map<String, dynamic> c) {
    final signedByOwner = c['signed_by_owner'] == true;
    final signedByTenant = c['signed_by_tenant'] == true;
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(16))),
      builder: (_) => Padding(
        padding: const EdgeInsets.fromLTRB(20, 24, 20, 32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(child: Container(width: 40, height: 4, decoration: BoxDecoration(color: Colors.grey.shade300, borderRadius: BorderRadius.circular(2)))),
            const SizedBox(height: 16),
            Text(c['emoji'] ?? '📄', style: const TextStyle(fontSize: 28)),
            const SizedBox(height: 8),
            Text(c['property_title'] ?? '', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
            const SizedBox(height: 12),
            _detailRow('Début', c['start_date'] ?? '-'),
            _detailRow('Fin', c['end_date'] ?? '-'),
            _detailRow('Loyer', '\$${c['monthly_rent_usd'] ?? '-'}/mois'),
            _detailRow('Signé par propriétaire', signedByOwner ? '✓' : '✗'),
            _detailRow('Signé par locataire', signedByTenant ? '✓' : '✗'),
            const SizedBox(height: 16),
            if (!signedByOwner && !signedByTenant)
              SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  onPressed: () { Navigator.pop(context); _sign(c['id']); },
                  icon: const Icon(Icons.edit, size: 16),
                  label: const Text('Signer'),
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _detailRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: const TextStyle(fontSize: 11, color: Colors.grey)),
          Text(value, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600)),
        ],
      ),
    );
  }

  Color _paymentColor(String? s) {
    switch (s) {
      case 'paid': return AppColors.forest;
      case 'late': return AppColors.alert;
      default: return AppColors.gold;
    }
  }

  Widget _contractCard(Map<String, dynamic> c) {
    final status = c['status'] as String? ?? '';
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: InkWell(
        borderRadius: BorderRadius.circular(12),
        onTap: () => _showDetail(c),
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Row(
            children: [
              Text(c['emoji'] ?? '🏠', style: const TextStyle(fontSize: 24)),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(c['property_title'] ?? '', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 12)),
                    Text(c['tenant_name'] ?? c['owner_name'] ?? '', style: const TextStyle(fontSize: 10, color: Colors.grey)),
                    const SizedBox(height: 4),
                    Row(
                      children: [
                        if (c['monthly_rent_usd'] != null)
                          Text('\$${c['monthly_rent_usd']}/mois', style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w600, color: AppColors.gold)),
                        const Spacer(),
                        if (c['payment_status'] != null)
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                            decoration: BoxDecoration(
                              color: _paymentColor(c['payment_status']).withValues(alpha: 0.15),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(c['payment_status'], style: TextStyle(fontSize: 8, color: _paymentColor(c['payment_status']))),
                          ),
                      ],
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: _statusColor(status).withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Text(status, style: TextStyle(fontSize: 9, color: _statusColor(status))),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Color _statusColor(String s) {
    switch (s) {
      case 'active': return AppColors.forest;
      case 'pending': return AppColors.gold;
      case 'terminated': return AppColors.info;
      default: return Colors.grey;
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    if (!auth.isAuthenticated) {
      return Scaffold(
        appBar: AppBar(title: const Text('Mes contrats')),
        body: Center(
          child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
            const Text('Connectez-vous.', style: TextStyle(color: Colors.grey)),
            const SizedBox(height: 12),
            ElevatedButton(onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const LoginScreen())), child: const Text('Se connecter')),
          ]),
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: const Text('Mes contrats'),
        bottom: TabBar(
          controller: _tab,
          indicatorColor: Colors.white,
          tabs: const [
            Tab(text: 'Propriétaire'),
            Tab(text: 'Locataire'),
          ],
        ),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: AppColors.gold))
          : _error != null
              ? ApiErrorView(message: _error!, onRetry: _load)
              : RefreshIndicator(
                  onRefresh: _load,
                  child: TabBarView(
                    controller: _tab,
                    children: [
                      _contractList(_ownerContracts, 'Aucun contrat en tant que propriétaire.'),
                      _contractList(_tenantContracts, 'Aucun contrat en tant que locataire.'),
                    ],
                  ),
                ),
    );
  }

  Widget _contractList(List<dynamic> contracts, String emptyMsg) {
    if (contracts.isEmpty) {
      return ListView(
        children: [
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 60),
            child: Column(children: [
              const Text('📄', style: TextStyle(fontSize: 48)),
              const SizedBox(height: 12),
              Text(emptyMsg, style: const TextStyle(fontSize: 12, color: Colors.grey)),
            ]),
          ),
        ],
      );
    }
    return ListView.builder(
      padding: const EdgeInsets.all(12),
      itemCount: contracts.length,
      itemBuilder: (_, i) => _contractCard(contracts[i] as Map<String, dynamic>),
    );
  }
}
