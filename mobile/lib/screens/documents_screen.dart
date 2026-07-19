import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_client.dart';
import '../theme/app_colors.dart';
import '../widgets/api_error_view.dart';
import 'login/login_screen.dart';

class DocumentsScreen extends StatefulWidget {
  const DocumentsScreen({super.key});

  @override
  State<DocumentsScreen> createState() => _DocumentsScreenState();
}

class _DocumentsScreenState extends State<DocumentsScreen> {
  final _api = ApiClient();
  List<dynamic> _docs = [];
  bool _loading = true;
  String? _error;
  bool _showForm = false;
  final _titleCtrl = TextEditingController();
  final _urlCtrl = TextEditingController();
  final _notesCtrl = TextEditingController();
  String _docType = 'other';

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _titleCtrl.dispose();
    _urlCtrl.dispose();
    _notesCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    final auth = context.read<AuthProvider>();
    if (!auth.isAuthenticated) { setState(() => _loading = false); return; }
    setState(() => _loading = true);
    try {
      _docs = await _api.getDocuments();
      setState(() => _loading = false);
    } on ApiException catch (e) {
      setState(() { _error = e.message; _loading = false; });
    } catch (_) {
      setState(() { _error = 'Erreur'; _loading = false; });
    }
  }

  Future<void> _create() async {
    if (_titleCtrl.text.isEmpty || _urlCtrl.text.isEmpty) return;
    try {
      await _api.createDocument({'title': _titleCtrl.text, 'docType': _docType, 'fileUrl': _urlCtrl.text, 'notes': _notesCtrl.text});
      _titleCtrl.clear(); _urlCtrl.clear(); _notesCtrl.clear();
      setState(() => _showForm = false);
      await _load();
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e'), backgroundColor: AppColors.alert));
    }
  }

  Future<void> _delete(String id) async {
    try { await _api.deleteDocument(id); await _load(); } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    if (!auth.isAuthenticated) {
      return Scaffold(
        appBar: AppBar(title: const Text('Coffre-fort')),
        body: Center(child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
          const Text('Connectez-vous.', style: TextStyle(color: Colors.grey)),
          const SizedBox(height: 12),
          ElevatedButton(onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const LoginScreen())), child: const Text('Se connecter')),
        ])),
      );
    }

    return Scaffold(
      appBar: AppBar(title: const Text('Coffre-fort')),
      body: _loading
        ? const Center(child: CircularProgressIndicator(color: AppColors.gold))
        : _error != null
          ? ApiErrorView(message: _error!, onRetry: _load)
          : RefreshIndicator(
              onRefresh: _load,
              child: ListView(
                padding: const EdgeInsets.all(12),
                children: [
                  ElevatedButton.icon(
                    onPressed: () => setState(() => _showForm = !_showForm),
                    icon: const Icon(Icons.upload_file, size: 16),
                    label: const Text('Ajouter un document'),
                  ),
                  if (_showForm) ...[
                    const SizedBox(height: 8),
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(12),
                        child: Column(children: [
                          TextField(controller: _titleCtrl, decoration: const InputDecoration(labelText: 'Titre *', border: OutlineInputBorder()), style: const TextStyle(fontSize: 13)),
                          const SizedBox(height: 8),
                          TextField(controller: _urlCtrl, decoration: const InputDecoration(labelText: 'URL du fichier *', border: OutlineInputBorder()), style: const TextStyle(fontSize: 13)),
                          const SizedBox(height: 8),
                          DropdownButtonFormField(value: _docType, items: const [
                            DropdownMenuItem(value: 'title_deed', child: Text('Titre foncier', style: TextStyle(fontSize: 13))),
                            DropdownMenuItem(value: 'identity', child: Text('Pièce d\'identité', style: TextStyle(fontSize: 13))),
                            DropdownMenuItem(value: 'contract', child: Text('Contrat', style: TextStyle(fontSize: 13))),
                            DropdownMenuItem(value: 'receipt', child: Text('Quittance', style: TextStyle(fontSize: 13))),
                            DropdownMenuItem(value: 'other', child: Text('Autre', style: TextStyle(fontSize: 13))),
                          ], onChanged: (v) => setState(() => _docType = v ?? 'other'),
                            decoration: const InputDecoration(labelText: 'Type', border: OutlineInputBorder())),
                          const SizedBox(height: 8),
                          TextField(controller: _notesCtrl, decoration: const InputDecoration(labelText: 'Notes', border: OutlineInputBorder()), style: const TextStyle(fontSize: 13)),
                          const SizedBox(height: 8),
                          SizedBox(width: double.infinity, child: ElevatedButton(onPressed: _create, child: const Text('Enregistrer'))),
                        ]),
                      ),
                    ),
                  ],
                  const SizedBox(height: 12),
                  if (_docs.isEmpty)
                    const Padding(padding: EdgeInsets.all(40), child: Center(child: Text('Aucun document.', style: TextStyle(color: Colors.grey))))
                  else
                    ..._docs.map((d) {
                      final doc = d as Map<String, dynamic>;
                      return Card(
                        margin: const EdgeInsets.only(bottom: 6),
                        child: ListTile(
                          leading: Container(width: 36, height: 36, decoration: BoxDecoration(color: AppColors.cream, borderRadius: BorderRadius.circular(8)),
                            child: const Icon(Icons.description, size: 18, color: AppColors.gold)),
                          title: Text(doc['title'] ?? '', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                          subtitle: Text(doc['doc_type'] ?? '', style: const TextStyle(fontSize: 10, color: Colors.grey)),
                          trailing: IconButton(icon: const Icon(Icons.delete, size: 16, color: AppColors.alert), onPressed: () => _delete(doc['id'])),
                        ),
                      );
                    }),
                ],
              ),
            ),
    );
  }
}
