import 'package:flutter/material.dart';

class KongoLogo extends StatelessWidget {
  const KongoLogo({super.key, this.size = 28});

  final double size;

  @override
  Widget build(BuildContext context) {
    return Image.asset(
      'assets/images/kongoimmologo.png',
      width: size,
      height: size,
      fit: BoxFit.contain,
    );
  }
}
