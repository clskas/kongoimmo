import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../config/api_config.dart';
import '../providers/auth_provider.dart';
import '../services/api_client.dart';
import '../theme/app_colors.dart';
import 'login/login_screen.dart';

import '../widgets/api_error_view.dart';
import '../widgets/login_methods_card.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  final _api = ApiClient();
  Map<String, dynamic>? _profile;
  bool _loading = true;
  String? _error;

  final _nameController = TextEditingController();
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _nameController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() { _loading = true; _error = null; });
    try {
      final profile = await _api.getUserProfile();
      _nameController.text = (profile['full_name'] as String?) ?? '';
      setState(() { _profile = profile; _loading = false; });
    } on ApiException catch (e) {
      setState(() { _error = e.message; _loading = false; });
    } catch (_) {
      setState(() { _error = 'Erreur de chargement'; _loading = false; });
    }
  }

  Future<void> _save() async {
    setState(() => _saving = true);
    try {
      await _api.updateUserProfile({'fullName': _nameController.text});
      await _load();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Profil mis à jour'), duration: Duration(seconds: 2)),
        );
      }
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(e.message), backgroundColor: AppColors.alert),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Erreur'), backgroundColor: AppColors.alert),
        );
      }
    }
    setState(() => _saving = false);
  }

  Future<void> _deleteAccount() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Supprimer mon compte'),
        content: const Text(
          'Vos données personnelles seront effacées et vos annonces retirées. '
          'Les paiements et contrats déjà conclus sont conservés de façon anonyme.\n\n'
          'Cette action est définitive.',
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Annuler')),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: TextButton.styleFrom(foregroundColor: AppColors.alert),
            child: const Text('Supprimer définitivement'),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    final auth = context.read<AuthProvider>();
    try {
      await _api.deleteAccount();
      await auth.logoutAndClearPin();
      if (!mounted) return;
      Navigator.of(context).pushAndRemoveUntil(
        MaterialPageRoute(builder: (_) => const LoginScreen()),
        (_) => false,
      );
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(e.message), backgroundColor: AppColors.alert),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    if (!auth.isAuthenticated) {
      return Scaffold(
        appBar: AppBar(title: const Text('Mon profil')),
        body: Center(
          child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
            const Text('Connectez-vous pour voir votre profil.', style: TextStyle(fontSize: 12, color: Colors.grey)),
            const SizedBox(height: 12),
            ElevatedButton(
              onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const LoginScreen())),
              child: const Text('Se connecter'),
            ),
          ]),
        ),
      );
    }
    return Scaffold(
      appBar: AppBar(
        title: const Text('Mon profil'),
        actions: [
          IconButton(
            icon: const Icon(Icons.logout),
            tooltip: 'Déconnexion',
            onPressed: () async {
              final choice = await showDialog<String>(
                context: context,
                builder: (ctx) => AlertDialog(
                  title: const Text('Déconnexion'),
                  content: const Text(
                    'Restant connecté : prochain accès via PIN (sans SMS).\n'
                    'Déconnexion totale : un SMS OTP sera requis.',
                  ),
                  actions: [
                    TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Annuler')),
                    TextButton(
                      onPressed: () => Navigator.pop(ctx, 'session'),
                      child: const Text('Déconnexion'),
                    ),
                    TextButton(
                      onPressed: () => Navigator.pop(ctx, 'full'),
                      child: const Text('Tout effacer'),
                    ),
                  ],
                ),
              );
              if (!context.mounted) return;
              if (choice == 'session') {
                await auth.logout();
              } else if (choice == 'full') {
                await auth.logoutAndClearPin();
              } else {
                return;
              }
              if (!context.mounted) return;
              Navigator.of(context).pushAndRemoveUntil(
                MaterialPageRoute(builder: (_) => const LoginScreen()),
                (_) => false,
              );
            },
          ),
        ],
      ),
      body: _buildBody(),
    );
  }

  Widget _buildBody() {
    if (_loading) return const Center(child: CircularProgressIndicator());
    if (_error != null) return ApiErrorView(message: _error!, onRetry: _load);

    final initials = (_profile?['avatar_initials'] as String?) ??
        (_profile?['full_name'] as String?)?.substring(0, 1).toUpperCase() ?? '?';
    final name = (_profile?['full_name'] as String?) ?? 'Sans nom';
    final phone = (_profile?['phone'] as String?) ?? (_profile?['email'] as String?) ?? '';
    final role = (_profile?['role'] as String?) ?? 'seeker';
    final trustLevel = (_profile?['trust_level'] as String?) ?? '0';
    final rating = double.tryParse((_profile?['rating'] as String?) ?? '0') ?? 0;
    final reviewCount = (_profile?['review_count'] as int?) ?? 0;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Center(
            child: Column(
              children: [
                CircleAvatar(
                  radius: 36,
                  backgroundColor: AppColors.cream,
                  child: Text(initials, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: AppColors.gold)),
                ),
                const SizedBox(height: 8),
                Text(name, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                Text(phone, style: const TextStyle(fontSize: 12, color: Colors.grey)),
                const SizedBox(height: 6),
                _buildBadge(role),
                const SizedBox(height: 8),
              ],
            ),
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              _statBox('Confiance', '$trustLevel/3'),
              _statBox('Note', rating.toStringAsFixed(1)),
              _statBox('Avis', '$reviewCount'),
            ],
          ),
          const SizedBox(height: 20),
          const Text('Nom complet', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: Colors.grey)),
          const SizedBox(height: 6),
          TextField(
            controller: _nameController,
            style: const TextStyle(fontSize: 14),
            decoration: InputDecoration(
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
              contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
              hintText: 'Votre nom',
            ),
          ),
          const SizedBox(height: 16),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              onPressed: _saving ? null : _save,
              style: ElevatedButton.styleFrom(
                padding: const EdgeInsets.symmetric(vertical: 14),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
              ),
              child: Text(_saving ? 'Enregistrement...' : 'Enregistrer'),
            ),
          ),
          const SizedBox(height: 20),
          LoginMethodsCard(
            phone: _profile?['phone'] as String?,
            email: _profile?['email'] as String?,
            onLinked: _load,
          ),
          const SizedBox(height: 24),
          const Divider(),
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: const Icon(Icons.privacy_tip_outlined),
            title: const Text('Politique de confidentialité', style: TextStyle(fontSize: 13)),
            onTap: () => launchUrl(Uri.parse(ApiConfig.privacyUrl), mode: LaunchMode.externalApplication),
          ),
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: const Icon(Icons.delete_forever_outlined, color: AppColors.alert),
            title: const Text('Supprimer mon compte',
                style: TextStyle(fontSize: 13, color: AppColors.alert, fontWeight: FontWeight.w600)),
            onTap: _deleteAccount,
          ),
        ],
      ),
    );
  }

  Widget _buildBadge(String role) {
    final map = {
      'seeker': ('Chercheur', Colors.grey),
      'owner': ('Propriétaire', AppColors.forest),
      'agency': ('Agence', AppColors.info),
      'admin': ('Admin', AppColors.alert),
    };
    final (label, color) = map[role] ?? ('Chercheur', Colors.grey);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.15),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Text(label, style: TextStyle(fontSize: 10, fontWeight: FontWeight.w600, color: color)),
    );
  }

  Widget _statBox(String label, String value) {
    return Expanded(
      child: Container(
        margin: const EdgeInsets.symmetric(horizontal: 4),
        padding: const EdgeInsets.symmetric(vertical: 12),
        decoration: BoxDecoration(
          border: Border.all(color: AppColors.sand),
          borderRadius: BorderRadius.circular(10),
        ),
        child: Column(
          children: [
            Text(value, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppColors.gold)),
            Text(label, style: const TextStyle(fontSize: 10, color: Colors.grey)),
          ],
        ),
      ),
    );
  }
}
