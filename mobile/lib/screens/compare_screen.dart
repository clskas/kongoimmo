import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/property.dart';
import '../providers/compare_provider.dart';
import '../services/api_client.dart';
import '../theme/app_colors.dart';
import '../utils/format.dart';

class CompareScreen extends StatefulWidget {
  const CompareScreen({super.key});
  @override
  State<CompareScreen> createState() => _CompareScreenState();
}

class _CompareScreenState extends State<CompareScreen> {
  final _api = ApiClient();
  Map<String, Property> _properties = {};
  bool _loading = true;

  @override
  void initState() { super.initState(); _load(); }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final ids = context.read<CompareProvider>().ids;
      if (ids.isEmpty) { setState(() => _loading = false); return; }
      final all = await _api.getProperties();
      final map = <String, Property>{};
      for (final p in all) {
        if (ids.contains(p.id)) map[p.id] = p;
      }
      if (!mounted) return;
      setState(() { _properties = map; _loading = false; });
    } catch (_) { if (mounted) setState(() => _loading = false); }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Comparer'),
        actions: [
          TextButton(
            onPressed: () async {
              await context.read<CompareProvider>().clear();
              _load();
            },
            child: const Text('Effacer', style: TextStyle(fontSize: 11)),
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: AppColors.gold))
          : Consumer<CompareProvider>(
              builder: (context, cp, _) {
                if (cp.ids.isEmpty) {
                  return const Center(child: Text('Aucun bien sélectionné.', style: TextStyle(fontSize: 12, color: Colors.grey)));
                }
                final list = cp.ids.map((id) => _properties[id]).whereType<Property>().toList();
                if (list.length < 2) {
                  return const Center(child: Text('Sélectionnez au moins 2 biens.', style: TextStyle(fontSize: 12, color: Colors.grey)));
                }
                return ListView(
                  padding: const EdgeInsets.all(12),
                  children: [
                    for (final row in _rows)
                      _compareRow(row['label'] as String, list, row['render'] as String Function(Property)),
                  ],
                );
              },
            ),
    );
  }

  Widget _compareRow(String label, List<Property> list, String Function(Property) render) {
    return Container(
      margin: const EdgeInsets.only(bottom: 6),
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: AppColors.sand),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(label, style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w600, color: Colors.grey, letterSpacing: 0.5)),
        const SizedBox(height: 6),
        ...list.map((p) => Padding(
          padding: const EdgeInsets.only(bottom: 4),
          child: Row(children: [
            Expanded(child: Text(p.title, maxLines: 1, style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w500, color: AppColors.earth), overflow: TextOverflow.ellipsis)),
            const SizedBox(width: 8),
            Flexible(child: Text(render(p), textAlign: TextAlign.right, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600))),
          ]),
        )),
      ]),
    );
  }

  final _rows = <Map<String, dynamic>>[
    {'label': 'Prix USD', 'render': (Property p) => '${formatUsd(p.priceUsd)}${p.listingType == 'rent' ? '/mois' : ''}'},
    {'label': 'Prix FC', 'render': (Property p) => '≈ ${formatCdf(usdToCdf(p.priceUsd, priceCdf: p.priceCdf))}'},
    {'label': 'Type', 'render': (Property p) => p.propertyType == 'house' ? 'Maison' : p.propertyType == 'apartment' ? 'Appartement' : p.propertyType == 'villa' ? 'Villa' : p.propertyType == 'bureau' ? 'Bureau' : p.propertyType == 'terrain' ? 'Terrain' : (p.propertyType.isNotEmpty ? p.propertyType : '-')},
    {'label': 'Surface', 'render': (Property p) => p.areaSqm != null ? '${p.areaSqm!.round()} m²' : '-'},
    {'label': 'Chambres', 'render': (Property p) => p.bedrooms.toString()},
    {'label': 'Salle de bain', 'render': (Property p) => p.bathrooms.toString()},
    {'label': 'Commune', 'render': (Property p) => p.commune.isNotEmpty ? p.commune : '-'},
    {'label': 'Statut', 'render': (Property p) => p.listingType == 'rent' ? 'Location' : 'Vente'},
    {'label': 'Description', 'render': (Property p) => p.description != null && p.description!.length > 60 ? '${p.description!.substring(0, 60)}…' : (p.description ?? '-')},
  ];
}