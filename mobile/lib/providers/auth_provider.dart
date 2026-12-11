import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import '../config/api_config.dart';
import '../services/auth_service.dart';
import '../services/pin_service.dart';
import '../services/sync_service.dart';

class AuthProvider extends ChangeNotifier {
  String? _token;
  Map<String, dynamic>? _user;
  bool _loading = true;
  bool _needsPinSetup = false;
  bool _needsPinUnlock = false;

  String? get token => _token;
  Map<String, dynamic>? get user => _user;
  bool get loading => _loading;
  bool get isAuthenticated => _token != null;
  bool get needsPinSetup => _needsPinSetup;
  bool get needsPinUnlock => _needsPinUnlock;

  Future<void> init() async {
    _token = await AuthService.getToken();
    _user = await AuthService.getUser();
    if (_token != null) {
      final hasPin = await PinService.hasPin();
      if (!hasPin) {
        _needsPinSetup = true;
        _needsPinUnlock = false;
      } else {
        _needsPinSetup = false;
        _needsPinUnlock = !(await PinService.isSessionUnlocked());
      }
      SyncService.flushOutbox().catchError((_) => 0);
    }
    _loading = false;
    notifyListeners();
  }

  /// Cible de connexion : `{'phone': '+243…'}` (SMS) ou `{'email': 'nom@…'}`.
  static Map<String, String> target({String? phone, String? email}) =>
      (email != null && email.trim().isNotEmpty)
          ? {'email': email.trim().toLowerCase()}
          : {'phone': (phone ?? '').trim()};

  Future<Map<String, dynamic>> _post(String path, Map<String, dynamic> body, {bool auth = false}) async {
    final res = await http
        .post(
          Uri.parse('${ApiConfig.baseUrl}$path'),
          headers: {
            'Content-Type': 'application/json',
            if (auth && _token != null) 'Authorization': 'Bearer $_token',
          },
          body: jsonEncode(body),
        )
        .timeout(const Duration(seconds: 15));
    Map<String, dynamic> data = {};
    try {
      data = jsonDecode(res.body) as Map<String, dynamic>;
    } catch (_) {}
    if (res.statusCode != 200) {
      final msg = data['message'];
      throw AuthException(msg is String ? msg : msg is List ? msg.join(', ') : 'Erreur (${res.statusCode})');
    }
    return data;
  }

  /// Envoie un code de connexion. Retourne le code en mode dev (mock), sinon null.
  Future<String?> requestOtp(Map<String, String> target) async {
    final body = await _post('/auth/otp/request', target);
    return body['mock'] as String?;
  }

  Future<void> verifyOtp(Map<String, String> target, String code) async {
    final body = await _post('/auth/otp/verify', {...target, 'code': code});
    await _saveSession(body);

    final hasPin = await PinService.hasPin();
    if (!hasPin) {
      _needsPinSetup = true;
      _needsPinUnlock = false;
    } else {
      await PinService.unlockSession();
      _needsPinSetup = false;
      _needsPinUnlock = false;
    }
    notifyListeners();
  }

  /// Liaison d'un téléphone / e-mail au compte connecté : étape 1 (envoi du code).
  /// Retourne `{mock?, alreadyLinked?, message}`.
  Future<Map<String, dynamic>> requestLink(Map<String, String> target) =>
      _post('/auth/link/request', target, auth: true);

  /// Étape 2 : vérifie le code, lie l'identifiant et met à jour la session.
  Future<String> verifyLink(Map<String, String> target, String code) async {
    final body = await _post('/auth/link/verify', {...target, 'code': code}, auth: true);
    await _saveSession(body);
    notifyListeners();
    return (body['message'] as String?) ?? 'Lié';
  }

  Future<void> _saveSession(Map<String, dynamic> body) async {
    _token = body['token'] as String;
    _user = body['user'] as Map<String, dynamic>?;
    await AuthService.setToken(_token!);
    if (_user != null) await AuthService.setUser(_user!);
  }

  Future<void> markNeedsUnlock() async {
    if (_token != null && await PinService.hasPin()) {
      _needsPinUnlock = true;
      notifyListeners();
    }
  }

  Future<void> markPinReady() async {
    _needsPinSetup = false;
    _needsPinUnlock = false;
    notifyListeners();
  }

  Future<void> markUnlocked() async {
    _needsPinUnlock = false;
    notifyListeners();
  }

  Future<void> logout() async {
    _token = null;
    _user = null;
    _needsPinSetup = false;
    _needsPinUnlock = false;
    await AuthService.clearToken();
    await PinService.lockSession();
    notifyListeners();
  }

  /// Déconnexion totale — prochain login = code SMS / e-mail + PIN éventuel
  Future<void> logoutAndClearPin() async {
    await logout();
    await PinService.clear();
  }
}

class AuthException implements Exception {
  final String message;
  AuthException(this.message);
  @override
  String toString() => message;
}
