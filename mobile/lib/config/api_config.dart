/// URL de base de l'API KongoImmo.
///
/// Configurable via `--dart-define=API_URL=http://10.0.2.2:4000` (émulateur Android)
/// ou `--dart-define=API_URL=http://192.168.x.x:4000` (appareil physique).
class ApiConfig {
  static const String baseUrl = String.fromEnvironment(
    'API_URL',
    defaultValue: 'http://localhost:4000',
  );
}
