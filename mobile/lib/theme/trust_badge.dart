import 'package:flutter/material.dart';
import '../theme/app_colors.dart';

enum BadgeVariant { success, warning, danger, info, neutral }

class TrustBadge extends StatelessWidget {
  final String label;
  final BadgeVariant variant;

  const TrustBadge({super.key, required this.label, this.variant = BadgeVariant.neutral});

  Color get _bg {
    switch (variant) {
      case BadgeVariant.success:
        return AppColors.successBg;
      case BadgeVariant.warning:
        return AppColors.cream;
      case BadgeVariant.danger:
        return AppColors.dangerBg;
      case BadgeVariant.info:
        return AppColors.infoBg;
      case BadgeVariant.neutral:
        return AppColors.cream;
    }
  }

  Color get _fg {
    switch (variant) {
      case BadgeVariant.success:
        return AppColors.forest;
      case BadgeVariant.warning:
        return AppColors.gold;
      case BadgeVariant.danger:
        return AppColors.alert;
      case BadgeVariant.info:
        return AppColors.info;
      case BadgeVariant.neutral:
        return AppColors.earth;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: _bg,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: _fg.withValues(alpha: 0.5)),
      ),
      child: Text(label, style: TextStyle(fontSize: 9, fontWeight: FontWeight.w600, color: _fg)),
    );
  }
}
