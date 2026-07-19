import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/property.dart';
import '../providers/compare_provider.dart';
import '../providers/exchange_rate_provider.dart';
import '../services/api_client.dart';
import '../theme/app_colors.dart';
import '../theme/trust_badge.dart';
import '../utils/format.dart';
import '../widgets/ad_banner.dart';
import '../widgets/api_error_view.dart';
import 'compare_screen.dart';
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
  bool _showFilters = false;
  String? _propertyType;
  String? _bedrooms;
  String? _priceMin;
  String? _priceMax;
  String? _commune;
  final _communeCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _communeCtrl.dispose();
    super.dispose();
  }

  Map<String, String> _filterParams() {
    final params = <String, String>{};
    if (_filter == 'Location') params['listingType'] = 'Location';
    if (_filter == 'Vente') params['listingType'] = 'Vente';
    if (_filter == 'Vérifié') params['verified'] = 'true';
    if (_propertyType != null && _propertyType!.isNotEmpty) params['type'] = _propertyType!;
    if (_bedrooms != null && _bedrooms!.isNotEmpty) params['bedrooms'] = _bedrooms!;
    if (_priceMin != null && _priceMin!.isNotEmpty) params['budgetMin'] = _priceMin!;
    if (_priceMax != null && _priceMax!.isNotEmpty) params['budgetMax'] = _priceMax!;
    if (_commune != null && _commune!.isNotEmpty) params['commune'] = _commune!;
    return params;
  }

  Future<void> _load() async {
    setState(() { _loading = true; _error = null; });
    try {
      final list = await _api.getProperties(filters: _filterParams());
      if (!mounted) return;
      setState(() { _properties = list; _loading = false; });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() { _error = e.message; _loading = false; });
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
      body: Stack(
        children: [
          Column(
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(12, 12, 12, 0),
                child: Row(
                  children: [
                    Expanded(
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 4),
                        decoration: BoxDecoration(
                          color: const Color(0xFFF8F4EE),
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: const Color(0xFFE8DCC8)),
                        ),
                        child: TextField(
                          controller: _communeCtrl,
                          onChanged: (v) => _commune = v.isEmpty ? null : v,
                          decoration: const InputDecoration(
                            border: InputBorder.none,
                            hintText: 'Commune...',
                            hintStyle: TextStyle(fontSize: 11, color: Colors.grey),
                            isDense: true,
                            contentPadding: EdgeInsets.symmetric(vertical: 6),
                          ),
                          style: const TextStyle(fontSize: 11),
                        ),
                      ),
                    ),
                    const SizedBox(width: 6),
                    TextButton(
                      onPressed: () => setState(() => _showFilters = !_showFilters),
                      child: Text('⚙', style: TextStyle(fontSize: 16, color: _showFilters ? AppColors.gold : Colors.grey)),
                    ),
                  ],
                ),
              ),
              if (_showFilters) Padding(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                child: Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: const Color(0xFFE8DCC8)),
                  ),
                  child: Column(
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: DropdownButtonFormField<String>(
                              value: _propertyType,
                              decoration: const InputDecoration(labelText: 'Type', border: InputBorder.none, isDense: true, contentPadding: EdgeInsets.zero),
                              isExpanded: true,
                              items: const [
                                DropdownMenuItem(value: null, child: Text('Tous', style: TextStyle(fontSize: 10))),
                                DropdownMenuItem(value: 'villa', child: Text('Villa', style: TextStyle(fontSize: 10))),
                                DropdownMenuItem(value: 'apartment', child: Text('Appartement', style: TextStyle(fontSize: 10))),
                                DropdownMenuItem(value: 'house', child: Text('Maison', style: TextStyle(fontSize: 10))),
                                DropdownMenuItem(value: 'bureau', child: Text('Bureau', style: TextStyle(fontSize: 10))),
                                DropdownMenuItem(value: 'terrain', child: Text('Terrain', style: TextStyle(fontSize: 10))),
                              ],
                              onChanged: (v) => _propertyType = v,
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: DropdownButtonFormField<String>(
                              value: _bedrooms,
                              decoration: const InputDecoration(labelText: 'Chambres', border: InputBorder.none, isDense: true, contentPadding: EdgeInsets.zero),
                              isExpanded: true,
                              items: const [
                                DropdownMenuItem(value: null, child: Text('Toutes', style: TextStyle(fontSize: 10))),
                                DropdownMenuItem(value: '1', child: Text('1 ch', style: TextStyle(fontSize: 10))),
                                DropdownMenuItem(value: '2', child: Text('2 ch', style: TextStyle(fontSize: 10))),
                                DropdownMenuItem(value: '3', child: Text('3 ch', style: TextStyle(fontSize: 10))),
                                DropdownMenuItem(value: '4', child: Text('4 ch', style: TextStyle(fontSize: 10))),
                                DropdownMenuItem(value: '5', child: Text('5+ ch', style: TextStyle(fontSize: 10))),
                              ],
                              onChanged: (v) => _bedrooms = v,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Row(
                        children: [
                          Expanded(
                            child: TextField(
                              keyboardType: TextInputType.number,
                              onChanged: (v) => _priceMin = v.isEmpty ? null : v,
                              decoration: const InputDecoration(
                                hintText: 'Prix min \$', isDense: true, border: InputBorder.none,
                                hintStyle: TextStyle(fontSize: 10, color: Colors.grey),
                              ),
                              style: const TextStyle(fontSize: 10),
                            ),
                          ),
                          const Padding(padding: EdgeInsets.symmetric(horizontal: 4), child: Text('-', style: TextStyle(fontSize: 10))),
                          Expanded(
                            child: TextField(
                              keyboardType: TextInputType.number,
                              onChanged: (v) => _priceMax = v.isEmpty ? null : v,
                              decoration: const InputDecoration(
                                hintText: 'Prix max \$', isDense: true, border: InputBorder.none,
                                hintStyle: TextStyle(fontSize: 10, color: Colors.grey),
                              ),
                              style: const TextStyle(fontSize: 10),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      SizedBox(
                        width: double.infinity,
                        child: ElevatedButton(
                          onPressed: _load,
                          style: ElevatedButton.styleFrom(
                            backgroundColor: AppColors.gold,
                            padding: const EdgeInsets.symmetric(vertical: 8),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                          ),
                          child: const Text('Appliquer', style: TextStyle(fontSize: 11, color: Colors.white)),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 8),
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
              const SizedBox(height: 6),
              if (!_loading && _error == null) const Padding(
                padding: EdgeInsets.symmetric(horizontal: 12),
                child: AdBanner(position: 'search_banner'),
              ),
              const SizedBox(height: 4),
              if (!_loading && _error == null)
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  child: Align(
                    alignment: Alignment.centerLeft,
                    child: Text(
                      '${_properties.length} résultats',
                      style: const TextStyle(fontSize: 9, color: AppColors.gold, fontWeight: FontWeight.w700),
                    ),
                  ),
                ),
              Expanded(
                child: _loading
                    ? const Center(child: CircularProgressIndicator(color: AppColors.gold))
                    : _error != null
                        ? ApiErrorView(message: _error!, onRetry: _load)
                        : RefreshIndicator(
                            onRefresh: _load,
                            child: ListView.builder(
                              physics: const AlwaysScrollableScrollPhysics(),
                              padding: const EdgeInsets.all(12),
                              itemCount: _properties.length,
                              itemBuilder: (context, i) {
                                final p = _properties[i];
                                return Card(
                                  margin: const EdgeInsets.only(bottom: 8),
                                  child: ListTile(
                                    isThreeLine: true,
                                    leading: Container(
                                      width: 48, height: 48, alignment: Alignment.center,
                                      decoration: const BoxDecoration(color: AppColors.cream),
                                      child: Text(p.emoji),
                                    ),
                                    title: Text(p.title, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w600)),
                                    subtitle: Text(
                                      formatDualPrice(
                                        p.priceUsd,
                                        rate: context.watch<ExchangeRateProvider>().rate,
                                        priceCdf: p.priceCdf,
                                        perMonth: p.listingType == 'rent',
                                      ),
                                      maxLines: 2,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: AppColors.gold),
                                    ),
                                    trailing: FittedBox(
                                      fit: BoxFit.scaleDown,
                                      child: Row(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          Consumer<CompareProvider>(
                                            builder: (context, cp, _) => IconButton(
                                              icon: Icon(
                                                cp.has(p.id) ? Icons.balance : Icons.balance_outlined,
                                                size: 18,
                                                color: cp.has(p.id) ? AppColors.gold : Colors.grey,
                                              ),
                                              onPressed: () => cp.toggle(p.id),
                                              padding: EdgeInsets.zero,
                                              constraints: const BoxConstraints(),
                                            ),
                                          ),
                                          const SizedBox(width: 4),
                                          TrustBadge(
                                            label: p.listingLabel,
                                            variant: badgeVariant(p.verificationBadge),
                                          ),
                                        ],
                                      ),
                                    ),
                                    onTap: () => Navigator.of(context).push(
                                      MaterialPageRoute(builder: (_) => PropertyDetailScreen(propertyId: p.id)),
                                    ),
                                  ),
                                );
                              },
                            ),
                          ),
              ),
            ],
          ),
          Consumer<CompareProvider>(
            builder: (context, cp, _) {
              if (cp.ids.isEmpty) return const SizedBox.shrink();
              return Positioned(
                left: 0, right: 0, bottom: 0,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    border: Border(top: BorderSide(color: AppColors.gold.withValues(alpha: 0.2))),
                    boxShadow: [BoxShadow(color: AppColors.gold.withValues(alpha: 0.1), blurRadius: 8, offset: const Offset(0, -2))],
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: Text('⚖ ${cp.count} bien${cp.count > 1 ? 's' : ''} sélectionné${cp.count > 1 ? 's' : ''}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w500, color: AppColors.earth)),
                      ),
                      const Spacer(),
                      TextButton(
                        onPressed: () { cp.clear(); },
                        child: const Text('Effacer', style: TextStyle(fontSize: 10, color: Colors.grey)),
                      ),
                      const SizedBox(width: 4),
                      ElevatedButton(
                        onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const CompareScreen())),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppColors.gold,
                          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
                        ),
                        child: const Text('Comparer', style: TextStyle(fontSize: 10, color: Colors.white, fontWeight: FontWeight.w600)),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
        ],
      ),
    );
  }
}
