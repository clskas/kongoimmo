import 'dart:io';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_client.dart';
import '../theme/app_colors.dart';
import '../widgets/api_error_view.dart';
import 'login/login_screen.dart';

class UploadPhotoScreen extends StatefulWidget {
  const UploadPhotoScreen({super.key});

  @override
  State<UploadPhotoScreen> createState() => _UploadPhotoScreenState();
}

class _UploadPhotoScreenState extends State<UploadPhotoScreen> {
  final _api = ApiClient();
  final _picker = ImagePicker();
  List<dynamic> _properties = [];
  String? _selectedPropertyId;
  File? _image;
  bool _loading = true;
  bool _uploading = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadProperties();
  }

  Future<void> _loadProperties() async {
    final auth = context.read<AuthProvider>();
    if (!auth.isAuthenticated) { setState(() => _loading = false); return; }
    setState(() { _loading = true; _error = null; });
    try {
      final data = await _api.getOwnerDashboard();
      if (!mounted) return;
      setState(() {
        _properties = (data['properties'] as List<dynamic>?) ?? [];
        _loading = false;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() { _error = e.message; _loading = false; });
    } catch (_) {
      if (mounted) setState(() { _error = 'Erreur inattendue'; _loading = false; });
    }
  }

  Future<void> _pickImage(ImageSource source) async {
    final picked = await _picker.pickImage(source: source, imageQuality: 85);
    if (picked != null) setState(() => _image = File(picked.path));
  }

  Future<void> _upload() async {
    if (_image == null) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Sélectionnez une image d\'abord.')));
      return;
    }
    setState(() => _uploading = true);
    try {
      await _api.uploadPropertyImage(_image!.path);
      if (!mounted) return;
      setState(() { _image = null; _uploading = false; });
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Photo uploadée !'), backgroundColor: AppColors.forest));
    } on ApiException catch (e) {
      if (mounted) {
        setState(() => _uploading = false);
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message), backgroundColor: AppColors.alert));
      }
    } catch (_) {
      if (mounted) {
        setState(() => _uploading = false);
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Erreur lors de l\'upload'), backgroundColor: AppColors.alert));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    if (!auth.isAuthenticated) {
      return Scaffold(
        appBar: AppBar(title: const Text('Ajouter une photo')),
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
      appBar: AppBar(title: const Text('Ajouter une photo')),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: AppColors.gold))
          : _error != null
              ? ApiErrorView(message: _error!, onRetry: _loadProperties)
              : ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    DropdownButtonFormField<String>(
                      value: _selectedPropertyId,
                      isExpanded: true,
                      decoration: const InputDecoration(labelText: 'Bien', border: OutlineInputBorder()),
                      items: _properties.map<DropdownMenuItem<String>>((p) {
                        final m = p as Map<String, dynamic>;
                        return DropdownMenuItem(value: m['id'] as String, child: Text('${m['emoji'] ?? '🏠'} ${m['title'] ?? ''}'));
                      }).toList(),
                      onChanged: (v) => setState(() => _selectedPropertyId = v),
                    ),
                    const SizedBox(height: 20),
                    if (_image != null) ...[
                      ClipRRect(
                        borderRadius: BorderRadius.circular(12),
                        child: Image.file(_image!, height: 200, width: double.infinity, fit: BoxFit.cover),
                      ),
                      const SizedBox(height: 12),
                    ],
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton.icon(
                            onPressed: _uploading ? null : () => _pickImage(ImageSource.gallery),
                            icon: const Icon(Icons.photo_library, size: 16),
                            label: const Text('Galerie'),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: OutlinedButton.icon(
                            onPressed: _uploading ? null : () => _pickImage(ImageSource.camera),
                            icon: const Icon(Icons.camera_alt, size: 16),
                            label: const Text('Caméra'),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 20),
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton(
                        onPressed: _uploading ? null : _upload,
                        child: _uploading
                            ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                            : const Text('Uploader la photo'),
                      ),
                    ),
                  ],
                ),
    );
  }
}
