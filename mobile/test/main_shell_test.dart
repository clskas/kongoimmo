import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';
import 'package:kongoimmo/providers/auth_provider.dart';
import 'package:kongoimmo/providers/compare_provider.dart';
import 'package:kongoimmo/providers/exchange_rate_provider.dart';
import 'package:kongoimmo/providers/socket_provider.dart';
import 'package:kongoimmo/screens/main_shell.dart';

void main() {
  testWidgets(
      'sans ENABLE_PAYMENTS : pas d’onglet Paiement et index des onglets corrects',
      (tester) async {
    await tester.pumpWidget(MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => AuthProvider()),
        ChangeNotifierProvider(create: (_) => CompareProvider()),
        ChangeNotifierProvider(create: (_) => SocketProvider()),
        ChangeNotifierProvider(create: (_) => ExchangeRateProvider()),
      ],
      child: const MaterialApp(home: MainShell()),
    ));
    await tester.pump(const Duration(milliseconds: 100));

    final labels = tester
        .widgetList<NavigationDestination>(find.byType(NavigationDestination))
        .map((d) => d.label)
        .toList();
    expect(labels,
        ['Accueil', 'Recherche', 'Messages', 'Confiance', 'Profil', 'Plus']);

    // « Confiance » (index 3) s'ouvre bien, sans décalage d'index.
    await tester.tap(find.byIcon(Icons.verified_user_outlined));
    await tester.pump(const Duration(milliseconds: 100));
    expect(
        tester.widget<NavigationBar>(find.byType(NavigationBar)).selectedIndex,
        3);
  });
}
