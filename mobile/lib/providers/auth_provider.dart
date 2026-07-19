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

  Future<String?> requestOtp(String phone) async {
    final res = await http
        .post(
          Uri.parse('${ApiConfig.baseUrl}/auth/otp/request'),
          headers: {'Content-Type': 'application/json'},
          body: jsonEncode({'phone': phone}),
        )
        .timeout(const Duration(seconds: 15));

    if (res.statusCode != 200) throw Exception('Erreur OTP');
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    return body['mock'] as String?;
  }

  Future<void> verifyOtp(String phone, String code) async {
    final res = await http
        .post(
          Uri.parse('${ApiConfig.baseUrl}/auth/otp/verify'),
          headers: {'Content-Type': 'application/json'},
          body: jsonEncode({'phone': phone, 'code': code}),
        )
        .timeout(const Duration(seconds: 15));

    if (res.statusCode != 200) throw Exception('Code invalide');
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    _token = body['token'] as String;
    _user = body['user'] as Map<String, dynamic>?;
    await AuthService.setToken(_token!);
    if (_user != null) await AuthService.setUser(_user!);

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

  /// Déconnexion totale — prochain login = OTP SMS + PIN éventuel
  Future<void> logoutAndClearPin() async {
    await logout();
    await PinService.clear();
  }
}
