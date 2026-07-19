import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_client.dart';
import '../theme/app_colors.dart';
import '../widgets/api_error_view.dart';
import 'login/login_screen.dart';

class VisitsScreen extends StatefulWidget {
  const VisitsScreen({super.key});

  @override
  State<VisitsScreen> createState() => _VisitsScreenState();
}

class _VisitsScreenState extends State<VisitsScreen> {
  final _api = ApiClient();
  List<dynamic> _bookings = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final auth = context.read<AuthProvider>();
    if (!auth.isAuthenticated) { setState(() => _loading = false); return; }
    setState(() => _loading = true);
    try {
      _bookings = await _api.getMyVisitBookings();
      setState(() => _loading = false);
    } on ApiException catch (e) {
      setState(() { _error = e.message; _loading = false; });
    } catch (_) {
      setState(() { _error = 'Erreur'; _loading = false; });
    }
  }

  Color _statusColor(String s) {
    switch (s) {
      case 'accepted': return AppColors.forest;
      case 'completed': return AppColors.info;
      case 'cancelled': return AppColors.alert;
      default: return AppColors.gold;
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    if (!auth.isAuthenticated) {
      return Scaffold(
        appBar: AppBar(title: const Text('Mes visites')),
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
      appBar: AppBar(title: const Text('Mes visites')),
      body: _loading
        ? const Center(child: CircularProgressIndicator(color: AppColors.gold))
        : _error != null
          ? ApiErrorView(message: _error!, onRetry: _load)
          : RefreshIndicator(
              onRefresh: _load,
              child: _bookings.isEmpty
                ? ListView(
                    children: const [Padding(padding: EdgeInsets.all(40), child: Center(child: Text('Aucune visite.', style: TextStyle(color: Colors.grey))))])
                : ListView.builder(
                    padding: const EdgeInsets.all(12),
                    itemCount: _bookings.length,
                    itemBuilder: (_, i) {
                      final b = _bookings[i] as Map<String, dynamic>;
                      return Card(
                        margin: const EdgeInsets.only(bottom: 8),
                        child: Padding(
                          padding: const EdgeInsets.all(12),
                          child: Row(children: [
                            Text(b['emoji'] ?? '🏠', style: const TextStyle(fontSize: 24)),
                            const SizedBox(width: 12),
                            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                              Text(b['property_title'] ?? '', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 12)),
                              Text('${b['date']} · ${(b['start_time'] as String?)?.substring(0, 5)}-${(b['end_time'] as String?)?.substring(0, 5)}',
                                style: const TextStyle(fontSize: 10, color: Colors.grey)),
                            ])),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                              decoration: BoxDecoration(
                                color: _statusColor(b['status'] as String).withValues(alpha: 0.15),
                                borderRadius: BorderRadius.circular(10),
                              ),
                              child: Text(b['status'] as String, style: TextStyle(fontSize: 9, color: _statusColor(b['status'] as String))),
                            ),
                          ]),
                        ),
                      );
                    },
                  ),
            ),
    );
  }
}
