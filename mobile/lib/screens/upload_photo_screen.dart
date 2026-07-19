import 'dart:io';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';
import 'package:video_player/video_player.dart';
import '../config/api_config.dart';
import '../providers/auth_provider.dart';
import '../services/api_client.dart';
import '../theme/app_colors.dart';
import '../widgets/api_error_view.dart';
import 'login/login_screen.dart';

/// Ajouter photos et vidéos (maisons, parcelles, etc.) à un bien.
class UploadPhotoScreen extends StatefulWidget {
  const UploadPhotoScreen({super.key});

  @override
  State<UploadPhotoScreen> createState() => _UploadPhotoScreenState();
}

class _UploadPhotoScreenState extends State<UploadPhotoScreen> {
  final _api = ApiClient();
  final _picker = ImagePicker();
  List<dynamic> _properties = [];
  List<Map<String, dynamic>> _media = [];
  String? _selectedPropertyId;
  File? _pending;
  bool _pendingIsVideo = false;
  bool _loading = true;
  bool _uploading = false;
  String? _error;
  VideoPlayerController? _previewCtrl;

  @override
  void initState() {
    super.initState();
    _loadProperties();
  }

  @override
  void dispose() {
    _previewCtrl?.dispose();
    super.dispose();
  }

  String _absUrl(String url) {
    if (url.startsWith('http')) return url;
    return '${ApiConfig.baseUrl}$url';
  }

  Future<void> _loadProperties() async {
    final auth = context.read<AuthProvider>();
    if (!auth.isAuthenticated) {
      setState(() => _loading = false);
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final data = await _api.getOwnerDashboard();
      if (!mounted) return;
      setState(() {
        _properties = (data['listings'] as List<dynamic>?) ??
            (data['properties'] as List<dynamic>?) ??
            [];
        _loading = false;
      });
      if (_selectedPropertyId != null) await _loadMedia();
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.message;
        _loading = false;
      });
    } catch (_) {
      if (mounted) {
        setState(() {
          _error = 'Erreur inattendue';
          _loading = false;
        });
      }
    }
  }

  Future<void> _loadMedia() async {
    final id = _selectedPropertyId;
    if (id == null) {
      setState(() => _media = []);
      return;
    }
    try {
      final list = await _api.getPropertyMedia(id);
      if (mounted) setState(() => _media = list);
    } catch (_) {
      if (mounted) setState(() => _media = []);
    }
  }

  Future<void> _setPending(File file, {required bool isVideo}) async {
    await _previewCtrl?.dispose();
    _previewCtrl = null;
    if (isVideo) {
      final ctrl = VideoPlayerController.file(file);
      await ctrl.initialize();
      _previewCtrl = ctrl;
    }
    if (!mounted) return;
    setState(() {
      _pending = file;
      _pendingIsVideo = isVideo;
    });
  }

  Future<void> _pickImage(ImageSource source) async {
    final picked = await _picker.pickImage(source: source, imageQuality: 85);
    if (picked != null) await _setPending(File(picked.path), isVideo: false);
  }

  Future<void> _pickVideo(ImageSource source) async {
    final picked = await _picker.pickVideo(
      source: source,
      maxDuration: const Duration(minutes: 3),
    );
    if (picked != null) await _setPending(File(picked.path), isVideo: true);
  }

  Future<void> _upload() async {
    if (_pending == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Choisissez une photo ou une vidéo.')),
      );
      return;
    }
    if (_selectedPropertyId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Sélectionnez un bien.')),
      );
      return;
    }
    setState(() => _uploading = true);
    try {
      final duration = _pendingIsVideo && _previewCtrl != null
          ? _previewCtrl!.value.duration.inSeconds
          : null;
      final wasVideo = _pendingIsVideo;
      await _api.uploadPropertyMedia(
        _pending!.path,
        propertyId: _selectedPropertyId!,
        durationSeconds: duration,
      );
      await _previewCtrl?.dispose();
      _previewCtrl = null;
      if (!mounted) return;
      setState(() {
        _pending = null;
        _pendingIsVideo = false;
        _uploading = false;
      });
      await _loadMedia();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(wasVideo ? 'Vidéo enregistrée !' : 'Média enregistré !'),
          backgroundColor: AppColors.forest,
        ),
      );
    } on ApiException catch (e) {
      if (mounted) {
        setState(() => _uploading = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(e.message), backgroundColor: AppColors.alert),
        );
      }
    } catch (_) {
      if (mounted) {
        setState(() => _uploading = false);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Erreur lors de l\'upload'),
            backgroundColor: AppColors.alert,
          ),
        );
      }
    }
  }

  Future<void> _deleteMedia(String mediaId) async {
    final propertyId = _selectedPropertyId;
    if (propertyId == null) return;
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Supprimer ?'),
        content: const Text('Ce média sera retiré du bien.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Annuler')),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Supprimer')),
        ],
      ),
    );
    if (ok != true) return;
    try {
      await _api.deletePropertyMedia(propertyId, mediaId);
      await _loadMedia();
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
        appBar: AppBar(title: const Text('Photos & vidéos')),
        body: Center(
          child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
            const Text('Connectez-vous.', style: TextStyle(color: Colors.grey)),
            const SizedBox(height: 12),
            ElevatedButton(
              onPressed: () => Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => const LoginScreen()),
              ),
              child: const Text('Se connecter'),
            ),
          ]),
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(title: const Text('Photos & vidéos')),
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
                      decoration: const InputDecoration(
                        labelText: 'Bien (maison, parcelle…)',
                        border: OutlineInputBorder(),
                      ),
                      items: _properties.map<DropdownMenuItem<String>>((p) {
                        final m = p as Map<String, dynamic>;
                        final id = m['id'] as String?;
                        if (id == null) {
                          return const DropdownMenuItem(value: '', child: Text('—'));
                        }
                        return DropdownMenuItem(
                          value: id,
                          child: Text(
                            '${m['emoji'] ?? '🏠'} ${m['title'] ?? ''}',
                            overflow: TextOverflow.ellipsis,
                          ),
                        );
                      }).where((e) => e.value != null && e.value!.isNotEmpty).toList(),
                      onChanged: (v) async {
                        setState(() => _selectedPropertyId = v);
                        await _loadMedia();
                      },
                    ),
                    const SizedBox(height: 16),
                    const Text(
                      'Ajouter une photo ou une vidéo (visite du bien)',
                      style: TextStyle(fontWeight: FontWeight.w600),
                    ),
                    const SizedBox(height: 8),
                    if (_pending != null) ...[
                      ClipRRect(
                        borderRadius: BorderRadius.circular(12),
                        child: _pendingIsVideo && _previewCtrl != null && _previewCtrl!.value.isInitialized
                            ? AspectRatio(
                                aspectRatio: _previewCtrl!.value.aspectRatio == 0
                                    ? 16 / 9
                                    : _previewCtrl!.value.aspectRatio,
                                child: Stack(
                                  alignment: Alignment.center,
                                  children: [
                                    VideoPlayer(_previewCtrl!),
                                    IconButton(
                                      icon: Icon(
                                        _previewCtrl!.value.isPlaying
                                            ? Icons.pause_circle
                                            : Icons.play_circle,
                                        size: 48,
                                        color: Colors.white,
                                      ),
                                      onPressed: () {
                                        setState(() {
                                          if (_previewCtrl!.value.isPlaying) {
                                            _previewCtrl!.pause();
                                          } else {
                                            _previewCtrl!.play();
                                          }
                                        });
                                      },
                                    ),
                                  ],
                                ),
                              )
                            : Image.file(
                                _pending!,
                                height: 200,
                                width: double.infinity,
                                fit: BoxFit.cover,
                              ),
                      ),
                      const SizedBox(height: 12),
                    ],
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        OutlinedButton.icon(
                          onPressed: _uploading ? null : () => _pickImage(ImageSource.gallery),
                          icon: const Icon(Icons.photo_library, size: 16),
                          label: const Text('Photo galerie'),
                        ),
                        OutlinedButton.icon(
                          onPressed: _uploading ? null : () => _pickImage(ImageSource.camera),
                          icon: const Icon(Icons.camera_alt, size: 16),
                          label: const Text('Photo'),
                        ),
                        OutlinedButton.icon(
                          onPressed: _uploading ? null : () => _pickVideo(ImageSource.gallery),
                          icon: const Icon(Icons.video_library, size: 16),
                          label: const Text('Vidéo galerie'),
                        ),
                        OutlinedButton.icon(
                          onPressed: _uploading ? null : () => _pickVideo(ImageSource.camera),
                          icon: const Icon(Icons.videocam, size: 16),
                          label: const Text('Filmer'),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton(
                        onPressed: _uploading ? null : _upload,
                        child: _uploading
                            ? const SizedBox(
                                width: 18,
                                height: 18,
                                child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                              )
                            : Text(_pendingIsVideo ? 'Enregistrer la vidéo' : 'Enregistrer le média'),
                      ),
                    ),
                    if (_selectedPropertyId != null) ...[
                      const SizedBox(height: 28),
                      Text(
                        'Médias du bien (${_media.length})',
                        style: const TextStyle(fontWeight: FontWeight.w600),
                      ),
                      const SizedBox(height: 8),
                      if (_media.isEmpty)
                        const Text(
                          'Aucune photo ni vidéo pour ce bien.',
                          style: TextStyle(color: Colors.grey, fontSize: 13),
                        )
                      else
                        ..._media.map((m) {
                          final isVideo = (m['media_type'] ?? m['mediaType']) == 'video';
                          final url = _absUrl(m['url'] as String);
                          return Card(
                            margin: const EdgeInsets.only(bottom: 8),
                            child: ListTile(
                              leading: CircleAvatar(
                                backgroundColor: AppColors.cream,
                                child: Icon(
                                  isVideo ? Icons.videocam : Icons.image,
                                  color: AppColors.gold,
                                ),
                              ),
                              title: Text(isVideo ? 'Vidéo' : 'Photo'),
                              subtitle: Text(
                                url,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(fontSize: 11),
                              ),
                              trailing: IconButton(
                                icon: const Icon(Icons.delete_outline, color: AppColors.alert),
                                onPressed: () => _deleteMedia(m['id'] as String),
                              ),
                            ),
                          );
                        }),
                    ],
                  ],
                ),
    );
  }
}
