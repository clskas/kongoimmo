import 'package:flutter/material.dart';

import '../models/property.dart';
import '../services/api_client.dart';
import '../theme/app_colors.dart';
import '../theme/trust_badge.dart';
import '../utils/format.dart';
import '../widgets/api_error_view.dart';
import 'property_detail_screen.dart';

class SearchScreen extends StatefulWidget {
  const SearchScreen({super.key});

  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen> {
  final _api = ApiClient();
  String _filter = 'Tous';
  List<Property> _properties = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Map<String, String> _filterParams() {
    final params = <String, String>{};
    if (_filter == 'Location') params['listingType'] = 'Location';
    if (_filter == 'Vente') params['listingType'] = 'Vente';
    if (_filter == 'Vérifié') params['verified'] = 'true';
    return params;
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final list = await _api.getProperties(filters: _filterParams());
      if (!mounted) return;
      setState(() {
        _properties = list;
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

  void _setFilter(String f) {
    setState(() => _filter = f);
    _load();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Rechercher')),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 12, 12, 0),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 8),
              decoration: BoxDecoration(
                color: const Color(0xFFF8F4EE),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: const Color(0xFFE8DCC8)),
              ),
              child: const Row(
                children: [
                  Icon(Icons.search, size: 15, color: Colors.grey),
                  SizedBox(width: 7),
                  Text('Commune, quartier, budget…', style: TextStyle(fontSize: 11, color: Colors.grey)),
                ],
              ),
            ),
          ),
          const SizedBox(height: 10),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            child: Row(
              children: ['Tous', 'Location', 'Vente', 'Vérifié'].map((f) {
                final selected = _filter == f;
                return Padding(
                  padding: const EdgeInsets.only(right: 5),
                  child: FilterChip(
                    label: Text(f, style: TextStyle(fontSize: 10, color: selected ? Colors.white : Colors.grey)),
                    selected: selected,
                    onSelected: (_) => _setFilter(f),
                    selectedColor: AppColors.gold,
                    backgroundColor: Colors.transparent,
                    side: BorderSide(color: selected ? AppColors.gold : const Color(0xFFE8DCC8)),
                    showCheckmark: false,
                  ),
                );
              }).toList(),
            ),
          ),
          const SizedBox(height: 10),
          if (!_loading && _error == null)
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              child: Align(
                alignment: Alignment.centerLeft,
                child: Text(
                  '${_properties.length} résultats',
                  style: TextStyle(fontSize: 9, color: AppColors.gold, fontWeight: FontWeight.w700),
                ),
              ),
            ),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator(color: AppColors.gold))
                : _error != null
                    ? ApiErrorView(message: _error!, onRetry: _load)
                    : ListView.builder(
                        padding: const EdgeInsets.all(12),
                        itemCount: _properties.length,
                        itemBuilder: (context, i) {
                          final p = _properties[i];
                          return Card(
                            margin: const EdgeInsets.only(bottom: 8),
                            child: ListTile(
                              leading: Container(
                                width: 48,
                                height: 48,
                                alignment: Alignment.center,
                                decoration: const BoxDecoration(color: AppColors.cream),
                                child: Text(p.emoji),
                              ),
                              title: Text(p.title, style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w600)),
                              subtitle: Text(
                                formatUsd(p.priceUsd),
                                style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: AppColors.gold),
                              ),
                              trailing: TrustBadge(
                                label: p.listingLabel,
                                variant: badgeVariant(p.verificationBadge),
                              ),
                              onTap: () => Navigator.of(context).push(
                                MaterialPageRoute(builder: (_) => PropertyDetailScreen(propertyId: p.id)),
                              ),
                            ),
                          );
                        },
                      ),
          ),
        ],
      ),
    );
  }
}
