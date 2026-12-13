import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/property.dart';
import '../providers/exchange_rate_provider.dart';
import '../services/api_client.dart';
import '../theme/app_colors.dart';
import '../theme/trust_badge.dart';
import '../utils/format.dart';
import '../widgets/ad_banner.dart';
import '../widgets/api_error_view.dart';
import '../widgets/kongo_logo.dart';
import 'conversations_screen.dart';
import 'notifications_screen.dart';
import 'property_detail_screen.dart';
import 'publish_screen.dart';
import 'favorites_screen.dart';

class HomeScreen extends StatefulWidget {
  final VoidCallback? onSearchTap;
  final VoidCallback? onVerifyTap;
  final VoidCallback? onPaymentTap;

  const HomeScreen({
    super.key,
    this.onSearchTap,
    this.onVerifyTap,
    this.onPaymentTap,
  });

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final _api = ApiClient();
  List<Property> _properties = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() { super.initState(); _load(); }

  Future<void> _load() async {
    setState(() { _loading = true; _error = null; });
    try {
      final list = await _api.getProperties();
      if (!mounted) return;
      setState(() { _properties = list; _loading = false; });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() { _error = e.message; _loading = false; });
    }
  }

  @override
  Widget build(BuildContext context) {
    final featured = _properties.take(2).toList();

    return Scaffold(
      appBar: AppBar(
        leading: const Padding(padding: EdgeInsets.all(10), child: KongoLogo(size: 24)),
        title: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Text('KongoImmo'),
          Text('Kinshasa, RDC · Bienvenue 👋', style: TextStyle(fontSize: 9, color: Colors.white.withValues(alpha: 0.65))),
        ]),
        actions: [
          IconButton(
            icon: const Icon(Icons.message_outlined, size: 20),
            onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const ConversationsScreen())),
          ),
          IconButton(
            icon: const Icon(Icons.notifications_outlined, size: 20),
            onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const NotificationsScreen())),
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: AppColors.gold))
          : _error != null
              ? ApiErrorView(message: _error!, onRetry: _load)
              : ListView(
                  padding: const EdgeInsets.all(12),
                  children: [
                    GridView.count(
                      crossAxisCount: 2, shrinkWrap: true, physics: const NeverScrollableScrollPhysics(),
                      mainAxisSpacing: 8, crossAxisSpacing: 8, childAspectRatio: 1.4,
                      children: [
                        _shortcut(context, '🔍', 'Chercher un bien', AppColors.gold, widget.onSearchTap ?? () {}),
                        _shortcut(context, '➕', 'Publier annonce', AppColors.forest, () {
                          Navigator.of(context).push(MaterialPageRoute(builder: (_) => const PublishScreen()));
                        }),
                        _shortcut(context, '🛡', 'Vérifier un bien', AppColors.info, widget.onVerifyTap ?? () {}),
                        if (widget.onPaymentTap != null)
                          _shortcut(context, '🔒', 'Paiement sécurisé', AppColors.earth, widget.onPaymentTap!)
                        else
                          _shortcut(context, '❤', 'Mes favoris', AppColors.earth, () {
                            Navigator.of(context).push(MaterialPageRoute(builder: (_) => const FavoritesScreen()));
                          }),
                      ],
                    ),
                    const SizedBox(height: 8),
                    AdBanner(position: 'home_banner'),
                    const SizedBox(height: 8),
                    AdBanner(position: 'home_featured'),
                    const SizedBox(height: 12),
                    Text('BIENS EN VEDETTE', style: TextStyle(fontSize: 9, fontWeight: FontWeight.w700, letterSpacing: 1, color: AppColors.gold)),
                    const SizedBox(height: 8),
                    if (featured.isEmpty)
                      const Text('Aucun bien disponible pour le moment.', style: TextStyle(fontSize: 11, color: Colors.grey))
                    else
                      ...featured.map(_propertyCard),
                  ],
                ),
    );
  }

  Widget _shortcut(BuildContext context, String emoji, String label, Color color, VoidCallback onTap) {
    return Material(
      color: Colors.white, borderRadius: BorderRadius.circular(11),
      child: InkWell(
        borderRadius: BorderRadius.circular(11), onTap: onTap,
        child: Container(
          decoration: BoxDecoration(border: Border.all(color: AppColors.sand), borderRadius: BorderRadius.circular(11)),
          padding: const EdgeInsets.all(11),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(emoji, style: const TextStyle(fontSize: 20)),
            const Spacer(),
            Text(label, style: TextStyle(fontSize: 10, fontWeight: FontWeight.w600, color: color)),
          ]),
        ),
      ),
    );
  }

  Widget _propertyCard(Property p) {
    final variant = badgeVariant(p.verificationBadge);
    final rate = context.watch<ExchangeRateProvider>().rate;
    final dual = formatDualPrice(
      p.priceUsd,
      rate: rate,
      priceCdf: p.priceCdf,
      perMonth: p.listingType == 'rent',
    );
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(11)),
      child: InkWell(
        borderRadius: BorderRadius.circular(11),
        onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => PropertyDetailScreen(propertyId: p.id))),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Container(height: 82, alignment: Alignment.center,
            decoration: const BoxDecoration(color: AppColors.cream, borderRadius: BorderRadius.vertical(top: Radius.circular(11))),
            child: Text(p.emoji, style: const TextStyle(fontSize: 32))),
          Padding(padding: const EdgeInsets.all(10), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(p.title, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600)),
            Text(dual, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: AppColors.gold)),
            const SizedBox(height: 4),
            Row(children: [
              Expanded(child: Text('📍 ${p.commune}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 9, color: Colors.grey))),
              Flexible(child: TrustBadge(label: badgeLabel(p.verificationBadge), variant: variant)),
            ]),
          ])),
        ]),
      ),
    );
  }
}