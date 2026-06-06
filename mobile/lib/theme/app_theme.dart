import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'app_colors.dart';

class AppTheme {
  static ThemeData get light {
    return ThemeData(
      useMaterial3: true,
      scaffoldBackgroundColor: AppColors.sand,
      colorScheme: ColorScheme.fromSeed(
        seedColor: AppColors.gold,
        primary: AppColors.gold,
        secondary: AppColors.earth,
        surface: Colors.white,
      ),
      textTheme: TextTheme(
        displayLarge: GoogleFonts.playfairDisplay(
          fontWeight: FontWeight.w800,
          color: AppColors.earth,
        ),
        titleLarge: GoogleFonts.inter(fontWeight: FontWeight.w700, color: AppColors.ink),
        bodyMedium: GoogleFonts.inter(color: AppColors.ink),
        labelSmall: GoogleFonts.inter(fontSize: 11, color: Colors.grey),
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: AppColors.earth,
        foregroundColor: Colors.white,
        titleTextStyle: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w600, color: Colors.white),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: AppColors.gold,
          foregroundColor: Colors.white,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(11)),
          padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 20),
        ),
      ),
    );
  }
}
