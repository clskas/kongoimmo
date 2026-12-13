import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../config/api_config.dart';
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
  List<_TabId> _tabIds = const [];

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
    final tabs = <_Tab>[
      _Tab(
        const NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home),
            label: 'Accueil'),
        HomeScreen(
          onSearchTap: () => _selectTab(_TabId.search),
          onVerifyTap: () => _selectTab(_TabId.trust),
          onPaymentTap: ApiConfig.paymentsEnabled
              ? () => _selectTab(_TabId.payment)
              : null,
        ),
        _TabId.home,
      ),
      const _Tab(
          NavigationDestination(icon: Icon(Icons.search), label: 'Recherche'),
          SearchScreen(),
          _TabId.search),
      const _Tab(
          NavigationDestination(
              icon: Icon(Icons.chat_bubble_outline),
              selectedIcon: Icon(Icons.chat_bubble),
              label: 'Messages'),
          ConversationsScreen(),
          _TabId.messages,
          requiresAuth: true),
      const _Tab(
          NavigationDestination(
              icon: Icon(Icons.verified_user_outlined),
              selectedIcon: Icon(Icons.verified_user),
              label: 'Confiance'),
          TrustScreen(),
          _TabId.trust),
      if (ApiConfig.paymentsEnabled)
        const _Tab(
            NavigationDestination(
                icon: Icon(Icons.lock_outline),
                selectedIcon: Icon(Icons.lock),
                label: 'Paiement'),
            EscrowScreen(),
            _TabId.payment),
      const _Tab(
          NavigationDestination(
              icon: Icon(Icons.person_outline),
              selectedIcon: Icon(Icons.person),
              label: 'Profil'),
          ProfileScreen(),
          _TabId.profile,
          requiresAuth: true),
    ];
    _tabIds = tabs.map((t) => t.id).toList();
    final moreIndex = tabs.length;
    final index = _index.clamp(0, tabs.length - 1);

    return Scaffold(
      body: tabs[index].screen,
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
          selectedIndex: index,
          onDestinationSelected: (i) {
            if (i == moreIndex) {
              _showMoreSheet();
              return;
            }
            final auth = context.read<AuthProvider>();
            if (tabs[i].requiresAuth && !auth.isAuthenticated) {
              Navigator.of(context)
                  .push(MaterialPageRoute(builder: (_) => const LoginScreen()));
              return;
            }
            setState(() => _index = i);
          },
          backgroundColor: Colors.white,
          indicatorColor: AppColors.cream,
          labelBehavior: NavigationDestinationLabelBehavior.onlyShowSelected,
          destinations: [
            ...tabs.map((t) => t.destination),
            const NavigationDestination(
                icon: Icon(Icons.more_horiz), label: 'Plus'),
          ],
        ),
      ),
    );
  }

  void _selectTab(_TabId id) {
    final i = _tabIds.indexOf(id);
    if (i >= 0) setState(() => _index = i);
  }
}

class _MoreItem {
  final String emoji;
  final String label;
  final Widget screen;
  const _MoreItem(this.emoji, this.label, this.screen);
}

enum _TabId { home, search, messages, trust, payment, profile }

class _Tab {
  final NavigationDestination destination;
  final Widget screen;
  final _TabId id;
  final bool requiresAuth;
  const _Tab(this.destination, this.screen, this.id,
      {this.requiresAuth = false});
}
