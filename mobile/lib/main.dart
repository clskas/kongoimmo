import 'package:flutter/material.dart';
import 'theme/app_theme.dart';
import 'screens/splash_screen.dart';

void main() {
  runApp(const KongoImmoApp());
}

class KongoImmoApp extends StatelessWidget {
  const KongoImmoApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'KongoImmo',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light,
      home: const SplashScreen(),
    );
  }
}
