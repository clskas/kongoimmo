import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:video_player/video_player.dart';
import '../config/api_config.dart';
import '../models/property.dart';
import '../providers/auth_provider.dart';
import '../providers/exchange_rate_provider.dart';
import '../services/api_client.dart';
import '../theme/app_colors.dart';
import '../theme/trust_badge.dart';
import '../utils/format.dart';
import '../widgets/ad_banner.dart';
import '../widgets/api_error_view.dart';
import 'conversation_screen.dart';
import 'escrow_screen.dart';
import 'login/login_screen.dart';

class PropertyDetailScreen extends StatefulWidget {
  final String propertyId;
  const PropertyDetailScreen({super.key, required this.propertyId});

  @override
  State<PropertyDetailScreen> createState() => _PropertyDetailScreenState();
}

class _PropertyDetailScreenState extends State<PropertyDetailScreen> {
  final _api = ApiClient();
  Property? _property;
  bool _loading = true;
  String? _error;
  bool _reviewSent = false;
  int _rating = 5;
  final _commentCtrl = TextEditingController();

  List<dynamic> _priceHistory = [];
  Map<String, dynamic>? _communeInfo;
  bool _loadingExtra = false;
  List<Map<String, dynamic>> _media = [];
  bool _isFavorite = false;
  bool _favoriteBusy = false;

  @override
  void initState() { super.initState(); _load(); }

  @override
  void dispose() { _commentCtrl.dispose(); super.dispose(); }

  String _absUrl(String url) {
    if (url.startsWith('http')) return url;
    return '${ApiConfig.baseUrl}$url';
  }

  Future<void> _load() async {
    setState(() { _loading = true; _error = null; });
    try {
      final p = await _api.getProperty(widget.propertyId);
      if (!mounted) return;
      setState(() { _property = p; _loading = false; });
      _loadExtra();
      _loadMedia();
      _loadFavorite();
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() { _error = e.message; _loading = false; });
    }
  }

  Future<void> _loadMedia() async {
    try {
      final list = await _api.getPropertyMedia(widget.propertyId);
      if (mounted) setState(() => _media = list);
    } catch (_) {}
  }

  Future<void> _loadExtra() async {
    if (_property == null) return;
    setState(() => _loadingExtra = true);
    try {
      final results = await Future.wait([
        _api.getPriceHistory(widget.propertyId),
        _api.getCommuneInfoByName(_property!.commune),
      ], eagerError: false);
      if (!mounted) return;
      setState(() {
        _priceHistory = results[0] as List<dynamic>;
        _communeInfo = results[1] as Map<String, dynamic>?;
        _loadingExtra = false;
      });
    } catch (_) {
      if (mounted) setState(() => _loadingExtra = false);
    }
  }

  Future<void> _loadFavorite() async {
    if (!context.read<AuthProvider>().isAuthenticated) return;
    try {
      final favs = await _api.getFavorites();
      final ids = favs.map((f) => f is Map ? (f['id'] ?? (f['property'] is Map ? f['property']['id'] : null)) : null);
      if (mounted) setState(() => _isFavorite = ids.contains(widget.propertyId));
    } catch (_) {}
  }

  bool _requireLogin() {
    if (context.read<AuthProvider>().isAuthenticated) return true;
    Navigator.push(context, MaterialPageRoute(builder: (_) => const LoginScreen()));
    return false;
  }

  void _toast(String text, {Color? color}) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text), backgroundColor: color));
  }

  Future<void> _toggleFavorite() async {
    if (!_requireLogin() || _favoriteBusy) return;
    final add = !_isFavorite;
    setState(() { _favoriteBusy = true; _isFavorite = add; });
    try {
      if (add) {
        await _api.addFavorite(widget.propertyId);
      } else {
        await _api.removeFavorite(widget.propertyId);
      }
      if (mounted) _toast(add ? 'Ajouté à vos favoris' : 'Retiré de vos favoris');
    } catch (_) {
      if (mounted) {
        setState(() => _isFavorite = !add);
        _toast('Action impossible, réessayez', color: AppColors.alert);
      }
    } finally {
      if (mounted) setState(() => _favoriteBusy = false);
    }
  }

  /// Signalement d'une annonce (contenu publié par les utilisateurs — Apple 1.2).
  Future<void> _reportListing() async {
    if (!_requireLogin()) return;
    const reasons = {
      'fake_listing': 'Annonce fausse ou bien inexistant',
      'scam': 'Arnaque ou demande d\'argent suspecte',
      'wrong_info': 'Informations incorrectes (prix, photos…)',
      'other': 'Contenu choquant ou autre problème',
    };
    final reason = await showDialog<String>(
      context: context,
      builder: (ctx) => SimpleDialog(
        title: const Text('Signaler cette annonce'),
        children: [
          for (final e in reasons.entries)
            SimpleDialogOption(onPressed: () => Navigator.pop(ctx, e.key), child: Text(e.value)),
          SimpleDialogOption(onPressed: () => Navigator.pop(ctx), child: const Text('Annuler')),
        ],
      ),
    );
    if (reason == null || !mounted) return;
    try {
      await _api.createReport({
        'propertyId': widget.propertyId,
        'reason': reason,
        'description': 'Signalé depuis la fiche du bien dans l\'application',
      });
      if (mounted) _toast('Merci, notre équipe de modération va examiner cette annonce', color: AppColors.forest);
    } catch (_) {
      if (mounted) _toast('Signalement impossible, réessayez', color: AppColors.alert);
    }
  }

  Future<void> _contact() async {
    final auth = context.read<AuthProvider>();
    if (!auth.isAuthenticated || _property?.owner == null) return;
    try {
      final conv = await _api.createConversation(_property!.owner!.id, propertyId: _property!.id);
      if (!mounted) return;
      Navigator.of(context).push(MaterialPageRoute(builder: (_) =>
        ConversationScreen(conversationId: conv['id'] as String, title: _property!.owner!.name)));
    } catch (_) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Erreur')));
    }
  }

  Future<void> _sendReview() async {
    final auth = context.read<AuthProvider>();
    if (!auth.isAuthenticated || _property?.owner == null) return;
    try {
      await _api.createReview({
        'revieweeId': _property!.owner!.id,
        'propertyId': _property!.id,
        'rating': _rating,
        'comment': _commentCtrl.text,
      });
      if (!mounted) return;
      setState(() => _reviewSent = true);
    } catch (_) {}
  }

  String _statusLabel(String status) {
    switch (status) {
      case 'pending': return 'En modération';
      case 'active': return 'Active';
      case 'archived': return 'Archivé';
      case 'rented': return 'Loué';
      case 'sold': return 'Vendu';
      default: return status;
    }
  }

  void _shareWhatsApp() {
    final p = _property;
    if (p == null) return;
    final text = Uri.encodeComponent('*${p.title}*\n📍 ${p.addressDetail ?? p.commune}, ${p.commune}\n💰 ${formatUsd(p.priceUsd)}${p.listingType == 'rent' ? ' / mois' : ''}\n\nVoir sur KongoImmo : https://kongoimmo.com/properties/${p.id}');
    launchUrl(Uri.parse('https://wa.me/?text=$text'), mode: LaunchMode.externalApplication);
  }

  Future<void> _bookVisit(String slotId) async {
    try {
      await _api.bookVisitSlot(slotId);
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Visite réservée !'), backgroundColor: AppColors.forest));
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e'), backgroundColor: AppColors.alert));
    }
  }

  Future<void> _showVisitPicker() async {
    final auth = context.read<AuthProvider>();
    if (!auth.isAuthenticated) {
      Navigator.push(context, MaterialPageRoute(builder: (_) => const LoginScreen()));
      return;
    }
    try {
      final slots = await _api.getVisitSlots(widget.propertyId);
      if (!mounted) return;
      if (slots.isEmpty) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Aucun créneau disponible pour ce bien.'), backgroundColor: AppColors.gold));
        return;
      }
      await showDialog(
        context: context,
        builder: (ctx) => AlertDialog(
          title: const Text('Réserver une visite'),
          content: SizedBox(
            width: double.maxFinite,
            child: ListView.separated(
              shrinkWrap: true,
              itemCount: slots.length,
              separatorBuilder: (_, __) => const Divider(height: 1),
              itemBuilder: (_, i) {
                final s = slots[i] as Map<String, dynamic>;
                return ListTile(
                  title: Text(s['date'] ?? '', style: const TextStyle(fontSize: 12)),
                  subtitle: Text('${(s['start_time'] as String?)?.substring(0, 5)} - ${(s['end_time'] as String?)?.substring(0, 5)}', style: const TextStyle(fontSize: 10)),
                  onTap: () {
                    Navigator.pop(ctx);
                    _bookVisit(s['id']);
                  },
                );
              },
            ),
          ),
        ),
      );
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Erreur: $e'), backgroundColor: AppColors.alert));
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();

    if (_loading) {
      return Scaffold(
        appBar: AppBar(title: const Text('Chargement…')),
        body: const Center(child: CircularProgressIndicator(color: AppColors.gold)),
      );
    }
    if (_error != null || _property == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Erreur')),
        body: ApiErrorView(message: _error ?? 'Bien introuvable', onRetry: _load),
      );
    }

    final p = _property!;
    final rate = context.watch<ExchangeRateProvider>().rate;
    final dual = formatDualPrice(
      p.priceUsd,
      rate: rate,
      priceCdf: p.priceCdf,
      perMonth: p.listingType == 'rent',
      compact: false,
    );
    final chips = <String>[
      if (p.bedrooms > 0) '${p.bedrooms} chambres',
      if (p.bathrooms > 0) '${p.bathrooms} salles de bain',
      if (p.areaSqm != null) '${p.areaSqm!.toStringAsFixed(0)}m²',
      ...p.amenities,
    ];

    return Scaffold(
      appBar: AppBar(title: Text(p.title), actions: [
        IconButton(
          icon: Icon(_isFavorite ? Icons.favorite : Icons.favorite_border,
              size: 20, color: _isFavorite ? AppColors.alert : null),
          onPressed: _toggleFavorite,
          tooltip: _isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris',
        ),
        IconButton(icon: const Icon(Icons.share, size: 18), onPressed: _shareWhatsApp, tooltip: 'Partager sur WhatsApp'),
        PopupMenuButton<String>(
          tooltip: 'Options',
          onSelected: (v) { if (v == 'report') _reportListing(); },
          itemBuilder: (_) => const [
            PopupMenuItem(value: 'report', child: Text('Signaler cette annonce')),
          ],
        ),
      ]),
      body: ListView(
        padding: const EdgeInsets.all(12),
        children: [
          if (_media.isEmpty)
            Container(
              height: 105,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                gradient: const LinearGradient(colors: [AppColors.cream, Color(0xFFFDDFA0)]),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Text(p.emoji, style: const TextStyle(fontSize: 48)),
            )
          else
            SizedBox(
              height: 200,
              child: PageView.builder(
                itemCount: _media.length,
                itemBuilder: (_, i) {
                  final m = _media[i];
                  final isVideo = (m['media_type'] ?? m['mediaType']) == 'video';
                  final url = _absUrl(m['url'] as String);
                  if (isVideo) {
                    return _InlineVideo(url: url, key: ValueKey(m['id']));
                  }
                  return ClipRRect(
                    borderRadius: BorderRadius.circular(12),
                    child: Image.network(
                      url,
                      fit: BoxFit.cover,
                      width: double.infinity,
                      errorBuilder: (_, __, ___) => Center(child: Text(p.emoji, style: const TextStyle(fontSize: 48))),
                    ),
                  );
                },
              ),
            ),
          if (_media.length > 1)
            Padding(
              padding: const EdgeInsets.only(top: 6),
              child: Text(
                '${_media.length} médias · glissez pour parcourir',
                textAlign: TextAlign.center,
                style: const TextStyle(fontSize: 10, color: Colors.grey),
              ),
            ),
          const SizedBox(height: 10),
          Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(p.title, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
              Text('📍 ${p.addressDetail ?? p.commune}, ${p.commune}', style: const TextStyle(fontSize: 10, color: Colors.grey)),
            ])),
            Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
              TrustBadge(label: badgeLabel(p.verificationBadge), variant: badgeVariant(p.verificationBadge)),
              if (p.status != 'active') const SizedBox(height: 4),
              if (p.status != 'active')
                TrustBadge(
                  label: _statusLabel(p.status),
                  variant: p.status == 'pending' ? BadgeVariant.warning : BadgeVariant.neutral,
                ),
            ]),
          ]),
          const SizedBox(height: 8),
          Text(dual,
            maxLines: 3,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: AppColors.gold, height: 1.25)),
          if (p.description != null) ...[const SizedBox(height: 8), Text(p.description!, style: const TextStyle(fontSize: 11, color: Colors.grey))],
          const SizedBox(height: 10),
          Wrap(spacing: 4, runSpacing: 4, children: chips.map((e) => TrustBadge(label: e, variant: BadgeVariant.neutral)).toList()),
          if (p.owner != null) ...[
            const SizedBox(height: 12),
            Card(child: Padding(padding: const EdgeInsets.all(12), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('PROPRIÉTAIRE', style: TextStyle(fontSize: 9, fontWeight: FontWeight.w700, letterSpacing: 1, color: AppColors.gold)),
              const SizedBox(height: 8),
              Row(children: [
                CircleAvatar(backgroundColor: AppColors.cream, child: Text(p.owner!.initials, style: TextStyle(color: AppColors.gold, fontWeight: FontWeight.w700))),
                const SizedBox(width: 9),
                Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(p.owner!.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600)),
                  Text('${p.owner!.rating} ⭐', style: const TextStyle(fontSize: 9, color: Colors.grey)),
                ])),
                const TrustBadge(label: '✓ Vérifié', variant: BadgeVariant.success),
              ]),
            ]))),
          ],
          const SizedBox(height: 12),
          if (ApiConfig.paymentsEnabled) ...[
            SizedBox(width: double.infinity, child: ElevatedButton(
              onPressed: auth.isAuthenticated
                  ? () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const EscrowScreen()))
                  : () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const LoginScreen())),
              child: const Text('🔒 Payer le loyer en sécurité'),
            )),
            const SizedBox(height: 8),
          ],
          SizedBox(width: double.infinity, child: OutlinedButton(
            onPressed: auth.isAuthenticated ? _contact : () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const LoginScreen())),
            child: const Text('💬 Contacter le propriétaire'),
          )),
          const SizedBox(height: 8),
          SizedBox(width: double.infinity, child: OutlinedButton.icon(
            onPressed: _showVisitPicker,
            icon: const Icon(Icons.calendar_today, size: 14), label: const Text('Réserver une visite'),
          )),
          const SizedBox(height: 8),
          SizedBox(width: double.infinity, child: OutlinedButton.icon(
            onPressed: _shareWhatsApp,
            icon: const Icon(Icons.share, size: 14), label: const Text('Partager sur WhatsApp'),
          )),
          const SizedBox(height: 8),
          AdBanner(position: 'property_detail'),
          if (_loadingExtra) ...[
            const SizedBox(height: 12),
            const Center(child: SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: AppColors.gold))),
          ],
          if (_priceHistory.isNotEmpty) ...[
            const SizedBox(height: 12),
            Card(child: Padding(padding: const EdgeInsets.all(12), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('HISTORIQUE DES PRIX', style: TextStyle(fontSize: 9, fontWeight: FontWeight.w700, letterSpacing: 1, color: AppColors.gold)),
              const SizedBox(height: 8),
              ...(_priceHistory).take(5).map((h) {
                final entry = h as Map<String, dynamic>;
                return Padding(padding: const EdgeInsets.symmetric(vertical: 2), child: Row(children: [
                  Text(entry['date'] ?? '', style: const TextStyle(fontSize: 10, color: Colors.grey)),
                  const Spacer(),
                  Text(formatUsd((entry['price_usd'] as num).toDouble()), style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600)),
                ]));
              }),
            ]))),
          ],
          if (_communeInfo != null) ...[
            const SizedBox(height: 12),
            Card(child: Padding(padding: const EdgeInsets.all(12), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('QUARTIER', style: TextStyle(fontSize: 9, fontWeight: FontWeight.w700, letterSpacing: 1, color: AppColors.gold)),
              const SizedBox(height: 8),
              Text(_communeInfo!['commune'] ?? p.commune, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
              const SizedBox(height: 4),
              Text(_communeInfo!['description'] ?? '', style: const TextStyle(fontSize: 10, color: Colors.grey)),
              const SizedBox(height: 6),
              Wrap(spacing: 8, children: [
                if (_communeInfo!['avg_price_usd'] != null) Text('💰 \$${(_communeInfo!['avg_price_usd'] as num).toStringAsFixed(0)}/m²', style: const TextStyle(fontSize: 10)),
                if (_communeInfo!['security_rating'] != null) Text('🛡️ ${_communeInfo!['security_rating']}/5', style: const TextStyle(fontSize: 10)),
                if (_communeInfo!['transport_rating'] != null) Text('🚌 ${_communeInfo!['transport_rating']}/5', style: const TextStyle(fontSize: 10)),
              ]),
            ]))),
          ],
          if (auth.isAuthenticated && p.owner != null) ...[
            const SizedBox(height: 12),
            Card(child: Padding(padding: const EdgeInsets.all(12), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('AVIS', style: TextStyle(fontSize: 9, fontWeight: FontWeight.w700, letterSpacing: 1, color: AppColors.gold)),
              if (_reviewSent)
                const Text('✓ Avis envoyé', style: TextStyle(color: AppColors.forest, fontSize: 11))
              else ...[
                const SizedBox(height: 8),
                Row(children: List.generate(5, (i) => IconButton(
                  icon: Icon(i < _rating ? Icons.star : Icons.star_border, color: AppColors.gold, size: 20),
                  onPressed: () => setState(() => _rating = i + 1),
                ))),
                TextField(controller: _commentCtrl, decoration: const InputDecoration(hintText: 'Commentaire...', border: OutlineInputBorder()), maxLines: 2),
                const SizedBox(height: 8),
                ElevatedButton(onPressed: _sendReview, child: const Text('Envoyer')),
              ],
            ]))),
          ],
        ],
      ),
    );
  }
}

class _InlineVideo extends StatefulWidget {
  final String url;
  const _InlineVideo({super.key, required this.url});

  @override
  State<_InlineVideo> createState() => _InlineVideoState();
}

class _InlineVideoState extends State<_InlineVideo> {
  late final VideoPlayerController _ctrl;
  bool _ready = false;

  @override
  void initState() {
    super.initState();
    _ctrl = VideoPlayerController.networkUrl(Uri.parse(widget.url))
      ..initialize().then((_) {
        if (mounted) setState(() => _ready = true);
      });
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(12),
      child: ColoredBox(
        color: Colors.black,
        child: !_ready
            ? const Center(child: CircularProgressIndicator(color: AppColors.gold, strokeWidth: 2))
            : Stack(
                alignment: Alignment.center,
                children: [
                  AspectRatio(
                    aspectRatio: _ctrl.value.aspectRatio == 0 ? 16 / 9 : _ctrl.value.aspectRatio,
                    child: VideoPlayer(_ctrl),
                  ),
                  IconButton(
                    icon: Icon(
                      _ctrl.value.isPlaying ? Icons.pause_circle : Icons.play_circle,
                      color: Colors.white,
                      size: 48,
                    ),
                    onPressed: () {
                      setState(() {
                        if (_ctrl.value.isPlaying) {
                          _ctrl.pause();
                        } else {
                          _ctrl.play();
                        }
                      });
                    },
                  ),
                ],
              ),
      ),
    );
  }
}
