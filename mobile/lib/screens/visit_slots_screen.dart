import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_client.dart';
import '../theme/app_colors.dart';
import '../widgets/api_error_view.dart';
import 'login/login_screen.dart';

class VisitSlotsScreen extends StatefulWidget {
  const VisitSlotsScreen({super.key});

  @override
  State<VisitSlotsScreen> createState() => _VisitSlotsScreenState();
}

class _VisitSlotsScreenState extends State<VisitSlotsScreen> {
  final _api = ApiClient();
  List<dynamic> _slots = [];
  List<dynamic> _properties = [];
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
    setState(() { _loading = true; _error = null; });
    try {
      final results = await Future.wait([
        _api.getMyVisitSlots(),
        _api.getOwnerDashboard().then((d) => (d['properties'] as List<dynamic>?) ?? <dynamic>[]),
      ], eagerError: false);
      if (!mounted) return;
      setState(() {
        _slots = results[0];
        _properties = results[1];
        _loading = false;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() { _error = e.message; _loading = false; });
    } catch (_) {
      if (mounted) setState(() { _error = 'Erreur inattendue'; _loading = false; });
    }
  }

  Future<void> _delete(String id) async {
    try {
      await _api.deleteVisitSlot(id);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Créneau supprimé'), backgroundColor: AppColors.forest));
      _load();
    } on ApiException catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message), backgroundColor: AppColors.alert));
    }
  }

  Future<void> _create() async {
    if (_properties.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Publiez un bien d\'abord.'), backgroundColor: AppColors.gold));
      return;
    }
    String? selectedPropertyId;
    DateTime? selectedDate;
    TimeOfDay? startTime;
    TimeOfDay? endTime;
    final maxCtrl = TextEditingController(text: '5');

    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(16))),
      builder: (_) => StatefulBuilder(
        builder: (ctx, setModalState) => Padding(
          padding: EdgeInsets.fromLTRB(20, 24, 20, MediaQuery.of(ctx).viewInsets.bottom + 24),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Center(child: Container(width: 40, height: 4, decoration: BoxDecoration(color: Colors.grey.shade300, borderRadius: BorderRadius.circular(2)))),
                const SizedBox(height: 16),
                const Text('Nouveau créneau', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                const SizedBox(height: 16),
                DropdownButtonFormField<String>(
                  value: selectedPropertyId,
                  isExpanded: true,
                  decoration: const InputDecoration(labelText: 'Bien', border: OutlineInputBorder()),
                  items: _properties.map<DropdownMenuItem<String>>((p) {
                    final m = p as Map<String, dynamic>;
                    return DropdownMenuItem(value: m['id'] as String, child: Text('${m['emoji'] ?? '🏠'} ${m['title'] ?? ''}'));
                  }).toList(),
                  onChanged: (v) => setModalState(() => selectedPropertyId = v),
                ),
                const SizedBox(height: 12),
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  title: Text(selectedDate == null ? 'Choisir une date' : '${selectedDate!.day}/${selectedDate!.month}/${selectedDate!.year}',
                    style: const TextStyle(fontSize: 13)),
                  trailing: const Icon(Icons.calendar_today, size: 18),
                  onTap: () async {
                    final d = await showDatePicker(context: ctx, initialDate: DateTime.now(), firstDate: DateTime.now(), lastDate: DateTime.now().add(const Duration(days: 365)));
                    if (d != null) setModalState(() => selectedDate = d);
                  },
                ),
                Row(children: [
                  Expanded(child: ListTile(
                    contentPadding: EdgeInsets.zero,
                    title: Text(startTime == null ? 'Heure début' : startTime!.format(ctx), style: const TextStyle(fontSize: 13)),
                    onTap: () async {
                      final t = await showTimePicker(context: ctx, initialTime: TimeOfDay.now());
                      if (t != null) setModalState(() => startTime = t);
                    },
                  )),
                  Expanded(child: ListTile(
                    contentPadding: EdgeInsets.zero,
                    title: Text(endTime == null ? 'Heure fin' : endTime!.format(ctx), style: const TextStyle(fontSize: 13)),
                    onTap: () async {
                      final t = await showTimePicker(context: ctx, initialTime: TimeOfDay.now());
                      if (t != null) setModalState(() => endTime = t);
                    },
                  )),
                ]),
                TextField(
                  controller: maxCtrl,
                  keyboardType: TextInputType.number,
                  decoration: const InputDecoration(labelText: 'Max visiteurs', border: OutlineInputBorder()),
                ),
                const SizedBox(height: 16),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    onPressed: () async {
                      if (selectedPropertyId == null || selectedDate == null || startTime == null || endTime == null) {
                        ScaffoldMessenger.of(ctx).showSnackBar(const SnackBar(content: Text('Remplissez tous les champs')));
                        return;
                      }
                      Navigator.pop(ctx);
                      try {
                        final pad = (n) => n.toString().padLeft(2, '0');
                        await _api.createVisitSlot({
                          'propertyId': selectedPropertyId,
                          'date': '${selectedDate!.year}-${pad(selectedDate!.month)}-${pad(selectedDate!.day)}',
                          'start_time': '${pad(startTime!.hour)}:${pad(startTime!.minute)}:00',
                          'end_time': '${pad(endTime!.hour)}:${pad(endTime!.minute)}:00',
                          'max_visitors': int.tryParse(maxCtrl.text) ?? 5,
                        });
                        if (!mounted) return;
                        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Créneau créé !'), backgroundColor: AppColors.forest));
                        _load();
                      } on ApiException catch (e) {
                        if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message), backgroundColor: AppColors.alert));
                      }
                    },
                    child: const Text('Créer'),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
    maxCtrl.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    if (!auth.isAuthenticated) {
      return Scaffold(
        appBar: AppBar(title: const Text('Mes créneaux')),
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
      appBar: AppBar(title: const Text('Mes créneaux de visite')),
      floatingActionButton: FloatingActionButton(
        onPressed: _create,
        backgroundColor: AppColors.gold,
        child: const Icon(Icons.add, color: Colors.white),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: AppColors.gold))
          : _error != null
              ? ApiErrorView(message: _error!, onRetry: _load)
              : RefreshIndicator(
                  onRefresh: _load,
                  child: _slots.isEmpty
                      ? ListView(
                          children: const [
                            Padding(
                              padding: EdgeInsets.symmetric(vertical: 60),
                              child: Column(children: [
                                Text('📅', style: TextStyle(fontSize: 48)),
                                SizedBox(height: 12),
                                Text('Aucun créneau.', style: TextStyle(fontSize: 12, color: Colors.grey)),
                              ]),
                            ),
                          ],
                        )
                      : ListView.builder(
                          padding: const EdgeInsets.all(12),
                          itemCount: _slots.length,
                          itemBuilder: (_, i) {
                            final s = _slots[i] as Map<String, dynamic>;
                            return Dismissible(
                              key: ValueKey(s['id']),
                              direction: DismissDirection.endToStart,
                              background: Container(
                                alignment: Alignment.centerRight,
                                padding: const EdgeInsets.only(right: 20),
                                color: AppColors.alert,
                                child: const Icon(Icons.delete, color: Colors.white),
                              ),
                              onDismissed: (_) => _delete(s['id']),
                              child: Card(
                                margin: const EdgeInsets.only(bottom: 8),
                                child: Padding(
                                  padding: const EdgeInsets.all(12),
                                  child: Row(
                                    children: [
                                      Text(s['emoji'] ?? '🏠', style: const TextStyle(fontSize: 24)),
                                      const SizedBox(width: 12),
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Text(s['property_title'] ?? '', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 12)),
                                            Text(
                                              '${s['date']} · ${(s['start_time'] as String?)?.substring(0, 5)}-${(s['end_time'] as String?)?.substring(0, 5)}',
                                              style: const TextStyle(fontSize: 10, color: Colors.grey),
                                            ),
                                            const SizedBox(height: 2),
                                            Text(
                                              'Max: ${s['max_visitors'] ?? '-'} · Réservé: ${s['booking_count'] ?? 0}',
                                              style: const TextStyle(fontSize: 9, color: Colors.grey),
                                            ),
                                          ],
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            );
                          },
                        ),
                ),
    );
  }
}
