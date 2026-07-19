import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'providers/auth_provider.dart';
import 'providers/compare_provider.dart';
import 'providers/socket_provider.dart';
import 'providers/exchange_rate_provider.dart';
import 'services/pin_service.dart';
import 'services/sync_service.dart';
import 'theme/app_theme.dart';
import 'screens/splash_screen.dart';
import 'screens/pin/pin_screen.dart';
import 'widgets/socket_lifecycle.dart';

final GlobalKey<NavigatorState> appNavigatorKey = GlobalKey<NavigatorState>();

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(
    MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => AuthProvider()..init()),
        ChangeNotifierProvider(create: (_) => CompareProvider()),
        ChangeNotifierProvider(create: (_) => SocketProvider()),
        ChangeNotifierProvider(create: (_) => ExchangeRateProvider()..init()),
      ],
      child: const _App(),
    ),
  );
}

class _App extends StatefulWidget {
  const _App();

  @override
  State<_App> createState() => _AppState();
}

class _AppState extends State<_App> with WidgetsBindingObserver {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.paused) {
      PinService.lockSession();
      context.read<AuthProvider>().markNeedsUnlock();
    }
    if (state == AppLifecycleState.resumed) {
      SyncService.flushOutbox().catchError((_) => 0);
      final auth = context.read<AuthProvider>();
      if (auth.isAuthenticated && auth.needsPinUnlock) {
        appNavigatorKey.currentState?.pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const PinScreen(mode: PinMode.unlock)),
          (_) => false,
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      navigatorKey: appNavigatorKey,
      title: 'KongoImmo',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light,
      home: const SocketLifecycle(child: SplashScreen()),
    );
  }
}
