import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/property.dart';
import '../providers/auth_provider.dart';
import '../providers/exchange_rate_provider.dart';
import '../services/api_client.dart';
import '../theme/app_colors.dart';
import '../theme/trust_badge.dart';
import '../utils/format.dart';
import 'login/login_screen.dart';
import 'property_detail_screen.dart';

class FavoritesScreen extends StatefulWidget {
  const FavoritesScreen({super.key});

  @override
  State<FavoritesScreen> createState() => _FavoritesScreenState();
}

class _FavoritesScreenState extends State<FavoritesScreen> {
  final _api = ApiClient();
  List<Property> _favorites = [];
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
      final raw = await _api.getFavorites();
      final properties = <Property>[];
      for (final item in raw) {
        if (item is Map<String, dynamic>) {
          if (item['property'] != null) {
            properties.add(Property.fromJson(item['property'] as Map<String, dynamic>));
          } else if (item['id'] != null) {
            properties.add(Property.fromJson(item));
          }
        }
      }
      if (!mounted) return;
      setState(() {
        _favorites = properties;
        _loading = false;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.message;
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _error = 'Erreur inattendue.';
        _loading = false;
      });
    }
  }

  Future<void> _removeFavorite(Property p) async {
    final removed = p;
    setState(() => _favorites.removeWhere((f) => f.id == p.id));
    try {
      await _api.removeFavorite(p.id);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('${p.title} retiré des favoris'),
          backgroundColor: AppColors.earth,
          action: SnackBarAction(
            label: 'Annuler',
            textColor: Colors.white,
            onPressed: () {
              setState(() {
                _favorites.add(removed);
                _favorites.sort((a, b) => a.title.compareTo(b.title));
              });
              _api.addFavorite(removed.id);
            },
          ),
        ),
      );
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _favorites.add(removed));
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.message), backgroundColor: AppColors.alert),
      );
    } catch (_) {
      if (!mounted) return;
      setState(() => _favorites.add(removed));
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();

    if (!auth.isAuthenticated) {
      return Scaffold(
        appBar: AppBar(title: const Text('Mes favoris')),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.favorite_border, size: 64, color: AppColors.sand),
                const SizedBox(height: 16),
                const Text(
                  'Connectez-vous pour voir vos favoris',
                  style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 8),
                const Text(
                  'Enregistrez les biens qui vous plaisent et retrouvez-les facilement.',
                  style: TextStyle(fontSize: 11, color: Colors.grey),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 20),
                ElevatedButton.icon(
                  onPressed: () => Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const LoginScreen()),
                  ),
                  icon: const Icon(Icons.login, size: 16),
                  label: const Text('Se connecter'),
                ),
              ],
            ),
          ),
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(title: const Text('Mes favoris')),
      body: _buildBody(),
    );
  }

  Widget _buildBody() {
    if (_loading) {
      return const Center(child: CircularProgressIndicator(color: AppColors.gold));
    }
    if (_error != null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.error_outline, size: 48, color: AppColors.alert),
              const SizedBox(height: 12),
              Text(_error!, style: const TextStyle(fontSize: 12, color: Colors.grey), textAlign: TextAlign.center),
              const SizedBox(height: 16),
              ElevatedButton(onPressed: _load, child: const Text('Réessayer')),
            ],
          ),
        ),
      );
    }
    if (_favorites.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text('💔', style: TextStyle(fontSize: 48)),
              const SizedBox(height: 16),
              const Text(
                'Aucun favori pour le moment',
                style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
              ),
              const SizedBox(height: 8),
              const Text(
                'Appuyez sur le cœur d\'un bien pour l\'ajouter à vos favoris.',
                style: TextStyle(fontSize: 11, color: Colors.grey),
                textAlign: TextAlign.center,
              ),
            ],
          ),
        ),
      );
    }
    return RefreshIndicator(
      onRefresh: _load,
      color: AppColors.gold,
      child: ListView.separated(
        padding: const EdgeInsets.all(12),
        itemCount: _favorites.length,
        separatorBuilder: (_, __) => const SizedBox(height: 8),
        itemBuilder: (context, index) {
          final p = _favorites[index];
          return Dismissible(
            key: ValueKey(p.id),
            direction: DismissDirection.endToStart,
            onDismissed: (_) => _removeFavorite(p),
            background: Container(
              alignment: Alignment.centerRight,
              padding: const EdgeInsets.only(right: 20),
              decoration: BoxDecoration(
                color: AppColors.alert,
                borderRadius: BorderRadius.circular(11),
              ),
              child: const Icon(Icons.delete_outline, color: Colors.white),
            ),
            child: _FavoriteCard(
              property: p,
              onTap: () => Navigator.of(context).push(
                MaterialPageRoute(builder: (_) => PropertyDetailScreen(propertyId: p.id)),
              ),
              onRemove: () => _removeFavorite(p),
            ),
          );
        },
      ),
    );
  }
}

class _FavoriteCard extends StatelessWidget {
  final Property property;
  final VoidCallback onTap;
  final VoidCallback onRemove;

  const _FavoriteCard({
    required this.property,
    required this.onTap,
    required this.onRemove,
  });

  @override
  Widget build(BuildContext context) {
    final p = property;
    return Card(
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(11)),
      child: InkWell(
        borderRadius: BorderRadius.circular(11),
        onTap: onTap,
        onLongPress: onRemove,
        child: Padding(
          padding: const EdgeInsets.all(10),
          child: Row(
            children: [
              Container(
                width: 56,
                height: 56,
                alignment: Alignment.center,
                decoration: const BoxDecoration(
                  color: AppColors.cream,
                  borderRadius: BorderRadius.all(Radius.circular(9)),
                ),
                child: Text(p.emoji, style: const TextStyle(fontSize: 26)),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      p.title,
                      style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '📍 ${p.commune}',
                      style: const TextStyle(fontSize: 9, color: Colors.grey),
                    ),
                    const SizedBox(height: 4),
                    Row(
                      children: [
                        Expanded(
                          child: Text(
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
                        ),
                        const SizedBox(width: 6),
                        TrustBadge(
                          label: p.listingType == 'rent' ? 'Location' : 'Vente',
                          variant: BadgeVariant.neutral,
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              IconButton(
                icon: const Icon(Icons.favorite, size: 20, color: AppColors.alert),
                onPressed: onRemove,
                tooltip: 'Retirer des favoris',
              ),
            ],
          ),
        ),
      ),
    );
  }
}
