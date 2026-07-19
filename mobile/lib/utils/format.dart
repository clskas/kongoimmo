import '../theme/trust_badge.dart';

const double kDefaultUsdCdfRate = 2800;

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

/// Franc Congolais — libellé « FC » (équivalent CDF)
String formatCdf(double amount) {
  return '${amount.round().toString().replaceAllMapped(RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'), (m) => '${m[1]} ')} FC';
}

String formatFc(double amount) => formatCdf(amount);

double usdToCdf(double usd, {double rate = kDefaultUsdCdfRate, double? priceCdf}) {
  if (priceCdf != null) return priceCdf;
  return usd * rate;
}

/// Double devise pour listes / fiches (style Jumia House / apps RDC)
String formatDualPrice(
  double usd, {
  double rate = kDefaultUsdCdfRate,
  double? priceCdf,
  bool perMonth = false,
  bool compact = true,
}) {
  final cdf = usdToCdf(usd, rate: rate, priceCdf: priceCdf);
  final suffix = perMonth ? ' /mois' : '';
  if (compact) {
    return '${formatUsd(usd)}$suffix · ≈ ${formatCdf(cdf)}';
  }
  return '${formatUsd(usd)}$suffix\n≈ ${formatCdf(cdf)}';
}

String formatDateShort(String? iso) {
  if (iso == null) return '';
  try {
    final dt = DateTime.parse(iso);
    const months = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
    return '${dt.day} ${months[dt.month - 1]}';
  } catch (_) {
    return '';
  }
}
