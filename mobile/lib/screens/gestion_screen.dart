import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_client.dart';
import '../theme/app_colors.dart';
import '../theme/trust_badge.dart';
import 'documents_screen.dart';
import 'visits_screen.dart';
import 'receipts_screen.dart';
import 'login/login_screen.dart';
import 'publish_screen.dart';

class GestionScreen extends StatefulWidget {
  const GestionScreen({super.key});

  @override
  State<GestionScreen> createState() => _GestionScreenState();
}

class _GestionScreenState extends State<GestionScreen> {
  final _api = ApiClient();
  Map<String, dynamic>? _dashboard;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final auth = context.read<AuthProvider>();
    if (!auth.isAuthenticated) { setState(() => _loading = false); return; }
    try {
      final data = await _api.getOwnerDashboard();
      if (!mounted) return;
      setState(() { _dashboard = data; _loading = false; });
    } catch (_) { if (mounted) setState(() => _loading = false); }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();

    if (!auth.isAuthenticated) {
      return Scaffold(
        appBar: AppBar(title: const Text('Gestion')),
        body: Center(
          child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
            const Text('Connectez-vous pour gérer vos biens.', style: TextStyle(fontSize: 12, color: Colors.grey)),
            const SizedBox(height: 12),
            ElevatedButton(onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const LoginScreen())), child: const Text('Se connecter')),
          ]),
        ),
      );
    }

    if (_loading) {
      return Scaffold(appBar: AppBar(title: const Text('Gestion')), body: const Center(child: CircularProgressIndicator(color: AppColors.gold)));
    }

    final revenue = _dashboard?['monthlyRevenue'] ?? 0;
    final pending = _dashboard?['pendingPayments'] ?? 0;
    final occupancy = _dashboard?['occupancyRate'] ?? 0;
    final vacant = _dashboard?['vacantProperties'] ?? 0;
    final properties = (_dashboard?['properties'] as List<dynamic>?) ?? [];
    final listings = (_dashboard?['listings'] as List<dynamic>?) ?? [];

    String statusLabel(String s) {
      switch (s) {
        case 'pending': return 'En modération';
        case 'active': return 'Active';
        case 'archived': return 'Archivée';
        case 'rented': return 'Louée';
        case 'sold': return 'Vendue';
        default: return s;
      }
    }

    BadgeVariant statusVariant(String s) {
      switch (s) {
        case 'active': return BadgeVariant.success;
        case 'pending': return BadgeVariant.warning;
        case 'rented': return BadgeVariant.info;
        default: return BadgeVariant.neutral;
      }
    }

    return Scaffold(
      appBar: AppBar(title: const Text('Mes biens'), actions: [
        TextButton(onPressed: () {
          showDialog(context: context, builder: (ctx) => AlertDialog(
            title: const Text('Déconnexion'),
            content: const Text('Voulez-vous vraiment vous déconnecter ?'),
            actions: [
              TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Annuler')),
              TextButton(onPressed: () { auth.logout(); Navigator.pop(ctx); }, child: const Text('Se déconnecter', style: TextStyle(color: AppColors.alert))),
            ],
          ));
        }, child: const Text('Déconnexion', style: TextStyle(color: AppColors.alert, fontSize: 10))),
      ]),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(12),
        children: [
          GridView.count(
            crossAxisCount: 2, shrinkWrap: true, physics: const NeverScrollableScrollPhysics(),
            mainAxisSpacing: 8, crossAxisSpacing: 8, childAspectRatio: 1.6,
            children: [
              _stat('$revenue \$', 'Revenus du mois', AppColors.forest),
              _stat('$pending \$', 'En attente', AppColors.gold),
              _stat('$occupancy%', 'Taux occupation', AppColors.forest),
              _stat('$vacant', 'Biens vacants', AppColors.info),
            ],
          ),
          const SizedBox(height: 10),
          if (properties.isNotEmpty) Card(
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('MES BIENS', style: TextStyle(fontSize: 9, fontWeight: FontWeight.w700, letterSpacing: 1, color: AppColors.gold)),
                ...properties.map((b) => Padding(
                  padding: const EdgeInsets.symmetric(vertical: 7),
                  child: Row(children: [
                    Container(width: 34, height: 34, alignment: Alignment.center,
                      decoration: BoxDecoration(color: AppColors.cream, borderRadius: BorderRadius.circular(8)),
                      child: Text(b['emoji'] ?? '🏠')),
                    const SizedBox(width: 8),
                    Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(b['title'] ?? '', style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w600)),
                      Text('${b['tenant'] ?? ''} · \$${b['rent'] ?? ''}/mois', style: const TextStyle(fontSize: 9, color: Colors.grey)),
                    ])),
                    TrustBadge(label: b['paymentStatus'] == 'paid' ? '✓ Payé' : 'En retard',
                      variant: b['paymentStatus'] == 'paid' ? BadgeVariant.success : BadgeVariant.danger),
                  ]),
                )),
              ]),
            ),
          ),
          if (properties.isEmpty && listings.isEmpty) Padding(
            padding: const EdgeInsets.symmetric(vertical: 40),
            child: Column(children: [
              const Icon(Icons.home_outlined, size: 48, color: Colors.grey),
              const SizedBox(height: 12),
              const Text('Aucun bien pour le moment.', style: TextStyle(fontSize: 12, color: Colors.grey)),
              const SizedBox(height: 4),
              const Text('Publiez votre première annonce !', style: TextStyle(fontSize: 10, color: Colors.grey)),
              const SizedBox(height: 16),
              ElevatedButton.icon(
                onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const PublishScreen())),
                icon: const Icon(Icons.add, size: 16), label: const Text('Publier une annonce'),
              ),
            ]),
          ),
          if (listings.isNotEmpty) Card(
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('MES ANNONCES', style: TextStyle(fontSize: 9, fontWeight: FontWeight.w700, letterSpacing: 1, color: AppColors.gold)),
                ...listings.map((l) => Padding(
                  padding: const EdgeInsets.symmetric(vertical: 7),
                  child: Row(children: [
                    Container(width: 34, height: 34, alignment: Alignment.center,
                      decoration: BoxDecoration(color: AppColors.cream, borderRadius: BorderRadius.circular(8)),
                      child: Text(l['emoji'] ?? '🏠')),
                    const SizedBox(width: 8),
                    Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(l['title'] ?? '', style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w600)),
                      Text('${l['commune'] ?? ''} · \$${l['priceUsd'] ?? ''}${l['listingType'] == 'rent' ? '/mois' : ''}',
                          style: const TextStyle(fontSize: 9, color: Colors.grey)),
                    ])),
                    TrustBadge(
                      label: statusLabel(l['status'] as String? ?? ''),
                      variant: statusVariant(l['status'] as String? ?? ''),
                    ),
                  ]),
                )),
              ]),
            ),
          ),
          const SizedBox(height: 10),
          OutlinedButton.icon(
            onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const VisitsScreen())),
            icon: const Icon(Icons.calendar_month, size: 16), label: const Text('Mes visites'),
          ),
          const SizedBox(height: 6),
          OutlinedButton.icon(
            onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const DocumentsScreen())),
            icon: const Icon(Icons.folder, size: 16), label: const Text('Coffre-fort documents'),
          ),
          const SizedBox(height: 6),
          OutlinedButton.icon(
            onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const ReceiptsScreen())),
            icon: const Icon(Icons.receipt_long, size: 16), label: const Text('Quittances de loyer'),
          ),
          const SizedBox(height: 10),
          ElevatedButton(
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Rapport PDF (mock)')));
            },
            child: const Text('📄 Rapport mensuel PDF'),
          ),
          const SizedBox(height: 8),
          OutlinedButton(
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Ajouter un bien — ouvrir le web pour le moment')));
            },
            child: const Text('➕ Ajouter un bien'),
          ),
        ],
      ),
      ),
    );
  }

  Widget _stat(String value, String label, Color color) {
    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(color: const Color(0xFFF8F4EE), borderRadius: BorderRadius.circular(9)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(value, style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: color)),
        Text(label, style: const TextStyle(fontSize: 8, color: Colors.grey)),
      ]),
    );
  }
}
