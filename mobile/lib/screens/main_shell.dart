import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../theme/app_colors.dart';
import 'home_screen.dart';
import 'search_screen.dart';
import 'conversations_screen.dart';
import 'trust_screen.dart';
import 'escrow_screen.dart';
import 'profile_screen.dart';
import 'gestion_screen.dart';
import 'contracts_screen.dart';
import 'visit_slots_screen.dart';
import 'upload_photo_screen.dart';
import 'favorites_screen.dart';
import 'login/login_screen.dart';

class MainShell extends StatefulWidget {
  const MainShell({super.key});

  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> {
  int _index = 0;

  void _openScreen(Widget screen) {
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => screen));
  }

  void _showMoreSheet() {
    final items = <_MoreItem>[
      _MoreItem('❤', 'Favoris', const FavoritesScreen()),
      _MoreItem('🏠', 'Gestion', const GestionScreen()),
      _MoreItem('📄', 'Contrats', const ContractsScreen()),
      _MoreItem('📅', 'Créneaux', const VisitSlotsScreen()),
      _MoreItem('🎬', 'Photos & vidéos', const UploadPhotoScreen()),
    ];

    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(16))),
      builder: (_) => Padding(
        padding: const EdgeInsets.fromLTRB(20, 24, 20, 32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
                child: Container(
                    width: 40,
                    height: 4,
                    decoration: BoxDecoration(
                        color: Colors.grey.shade300,
                        borderRadius: BorderRadius.circular(2)))),
            const SizedBox(height: 16),
            Text('Plus',
                style: TextStyle(
                    fontSize: 9,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 1,
                    color: AppColors.gold)),
            const SizedBox(height: 12),
            ...items.map((item) => ListTile(
                  leading:
                      Text(item.emoji, style: const TextStyle(fontSize: 24)),
                  title: Text(item.label,
                      style: const TextStyle(
                          fontSize: 13, fontWeight: FontWeight.w600)),
                  trailing: const Icon(Icons.chevron_right,
                      size: 18, color: Colors.grey),
                  onTap: () {
                    Navigator.pop(context);
                    final auth = context.read<AuthProvider>();
                    if (!auth.isAuthenticated &&
                        (item.label == 'Gestion' || item.label == 'Créneaux')) {
                      Navigator.of(context).push(MaterialPageRoute(
                          builder: (_) => const LoginScreen()));
                      return;
                    }
                    _openScreen(item.screen);
                  },
                )),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final screens = <Widget>[
      HomeScreen(
        onSearchTap: () => setState(() => _index = 1),
        onVerifyTap: () => setState(() => _index = 3),
        onPaymentTap: () => setState(() => _index = 4),
      ),
      const SearchScreen(),
      const ConversationsScreen(),
      const TrustScreen(),
      const EscrowScreen(),
      const ProfileScreen(),
    ];

    return Scaffold(
      body: _index == 6 ? _buildMorePlaceholder() : screens[_index],
      bottomNavigationBar: NavigationBarTheme(
        data: NavigationBarThemeData(
          labelTextStyle: WidgetStateProperty.resolveWith((states) {
            if (states.contains(WidgetState.selected)) {
              return const TextStyle(
                  fontSize: 10, fontWeight: FontWeight.w600, height: 1.1);
            }
            return const TextStyle(fontSize: 9, height: 1.1);
          }),
        ),
        child: NavigationBar(
          selectedIndex: _index,
          onDestinationSelected: (i) {
            final auth = context.read<AuthProvider>();
            if ((i == 2 || i == 5) && !auth.isAuthenticated) {
              Navigator.of(context)
                  .push(MaterialPageRoute(builder: (_) => const LoginScreen()));
              return;
            }
            if (i == 6) {
              _showMoreSheet();
              return;
            }
            setState(() => _index = i);
          },
          backgroundColor: Colors.white,
          indicatorColor: AppColors.cream,
          labelBehavior: NavigationDestinationLabelBehavior.onlyShowSelected,
          destinations: const [
            NavigationDestination(
                icon: Icon(Icons.home_outlined),
                selectedIcon: Icon(Icons.home),
                label: 'Accueil'),
            NavigationDestination(icon: Icon(Icons.search), label: 'Recherche'),
            NavigationDestination(
                icon: Icon(Icons.chat_bubble_outline),
                selectedIcon: Icon(Icons.chat_bubble),
                label: 'Messages'),
            NavigationDestination(
                icon: Icon(Icons.verified_user_outlined),
                selectedIcon: Icon(Icons.verified_user),
                label: 'Confiance'),
            NavigationDestination(
                icon: Icon(Icons.lock_outline),
                selectedIcon: Icon(Icons.lock),
                label: 'Paiement'),
            NavigationDestination(
                icon: Icon(Icons.person_outline),
                selectedIcon: Icon(Icons.person),
                label: 'Profil'),
            NavigationDestination(icon: Icon(Icons.more_horiz), label: 'Plus'),
          ],
        ),
      ),
    );
  }

  Widget _buildMorePlaceholder() {
    return const Center(
        child: CircularProgressIndicator(color: AppColors.gold));
  }
}

class _MoreItem {
  final String emoji;
  final String label;
  final Widget screen;
  const _MoreItem(this.emoji, this.label, this.screen);
}
