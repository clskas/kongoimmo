/// URL de base de l'API KongoImmo.
///
/// Configurable via `--dart-define=API_URL=http://10.0.2.2:4000` (émulateur Android)
/// ou `--dart-define=API_URL=http://192.168.x.x:4000` (appareil physique).
class ApiConfig {
  /// En release (stores) : API de production par défaut, pour qu'un build
  /// oublié sans --dart-define ne pointe jamais vers localhost.
  static const String baseUrl = String.fromEnvironment(
    'API_URL',
    defaultValue: bool.fromEnvironment('dart.vm.product')
        ? 'https://kongoimmo-api.afri-soft.com'
        : 'http://localhost:4000',
  );

  /// Site web public (politique de confidentialité, suppression de compte).
  /// `--dart-define=WEB_URL=https://kongoimmo.afri-soft.com`
  static const String webUrl = String.fromEnvironment(
    'WEB_URL',
    defaultValue: 'https://kongoimmo.afri-soft.com',
  );

  static String get privacyUrl => '$webUrl/confidentialite';

  /// Paiement sécurisé (séquestre Mobile Money) dans l'app.
  /// Désactivé tant que le parcours n'est pas branché sur SerdiPay :
  /// l'écran actuel est une démonstration (bien et montant fixes).
  /// Activer avec `--dart-define=ENABLE_PAYMENTS=true`.
  static const bool paymentsEnabled = bool.fromEnvironment('ENABLE_PAYMENTS');
}
