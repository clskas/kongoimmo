import '../theme/trust_badge.dart';

String badgeLabel(String badge) {
  const map = {
    'certified': 'Bien certifié 🟢',
    'identity_verified': 'Identité vérifiée 🔵',
    'pending': 'En vérification',
    'unverified': 'Non vérifié',
    'partner': 'Agence partenaire 🥇',
  };
  return map[badge] ?? badge;
}

BadgeVariant badgeVariant(String badge) {
  const map = {
    'certified': BadgeVariant.success,
    'identity_verified': BadgeVariant.info,
    'pending': BadgeVariant.warning,
    'unverified': BadgeVariant.danger,
    'partner': BadgeVariant.neutral,
  };
  return map[badge] ?? BadgeVariant.neutral;
}

String formatUsd(double amount) {
  return '${amount.toStringAsFixed(0).replaceAllMapped(RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'), (m) => '${m[1]} ')} \$';
}

String formatCdf(double amount) {
  return '${amount.round().toString().replaceAllMapped(RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'), (m) => '${m[1]} ')} CDF';
}
