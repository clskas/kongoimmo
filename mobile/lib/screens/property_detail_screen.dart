import 'package:flutter/material.dart';

import '../models/property.dart';
import '../services/api_client.dart';
import '../theme/app_colors.dart';
import '../theme/trust_badge.dart';
import '../utils/format.dart';
import '../widgets/api_error_view.dart';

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

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final p = await _api.getProperty(widget.propertyId);
      if (!mounted) return;
      setState(() {
        _property = p;
        _loading = false;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.message;
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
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
    final cdf = p.priceCdf ?? p.priceUsd * 2800;
    final chips = <String>[
      if (p.bedrooms > 0) '${p.bedrooms} chambres',
      if (p.bathrooms > 0) '${p.bathrooms} salles de bain',
      if (p.areaSqm != null) '${p.areaSqm!.toStringAsFixed(0)}m²',
      ...p.amenities,
    ];

    return Scaffold(
      appBar: AppBar(title: Text(p.title)),
      body: ListView(
        padding: const EdgeInsets.all(12),
        children: [
          Container(
            height: 105,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              gradient: const LinearGradient(colors: [AppColors.cream, Color(0xFFFDDFA0)]),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Text(p.emoji, style: const TextStyle(fontSize: 48)),
          ),
          const SizedBox(height: 10),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(p.title, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
                    Text(
                      '📍 ${p.addressDetail ?? p.commune}, ${p.commune}',
                      style: const TextStyle(fontSize: 10, color: Colors.grey),
                    ),
                  ],
                ),
              ),
              TrustBadge(
                label: badgeLabel(p.verificationBadge),
                variant: badgeVariant(p.verificationBadge),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(
            '${formatUsd(p.priceUsd)}${p.listingType == 'rent' ? ' / mois' : ''} · ≈ ${formatCdf(cdf)}',
            style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: AppColors.gold),
          ),
          if (p.description != null) ...[
            const SizedBox(height: 8),
            Text(p.description!, style: const TextStyle(fontSize: 11, color: Colors.grey)),
          ],
          const SizedBox(height: 10),
          Wrap(
            spacing: 4,
            runSpacing: 4,
            children: chips
                .map((e) => TrustBadge(label: e, variant: BadgeVariant.neutral))
                .toList(),
          ),
          if (p.owner != null) ...[
            const SizedBox(height: 12),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'PROPRIÉTAIRE',
                      style: TextStyle(
                        fontSize: 9,
                        fontWeight: FontWeight.w700,
                        letterSpacing: 1,
                        color: AppColors.gold,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        CircleAvatar(
                          backgroundColor: AppColors.cream,
                          child: Text(
                            p.owner!.initials,
                            style: TextStyle(color: AppColors.gold, fontWeight: FontWeight.w700),
                          ),
                        ),
                        const SizedBox(width: 9),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                p.owner!.name,
                                style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600),
                              ),
                              Text(
                                'Propriétaire vérifié · ${p.owner!.rating} ⭐',
                                style: const TextStyle(fontSize: 9, color: Colors.grey),
                              ),
                            ],
                          ),
                        ),
                        const TrustBadge(label: '✓ Vérifié', variant: BadgeVariant.success),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ],
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(onPressed: () {}, child: const Text('🔒 Payer le loyer en sécurité')),
          ),
          const SizedBox(height: 8),
          OutlinedButton(onPressed: () {}, child: const Text('💬 Contacter le propriétaire')),
        ],
      ),
    );
  }
}
