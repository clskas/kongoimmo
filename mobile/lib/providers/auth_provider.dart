import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import '../config/api_config.dart';
import '../services/auth_service.dart';

class AuthProvider extends ChangeNotifier {
  String? _token;
  Map<String, dynamic>? _user;
  bool _loading = true;

  String? get token => _token;
  Map<String, dynamic>? get user => _user;
  bool get loading => _loading;
  bool get isAuthenticated => _token != null;

  Future<void> init() async {
    _token = await AuthService.getToken();
    _loading = false;
    notifyListeners();
  }

  Future<String?> requestOtp(String phone) async {
    final res = await http.post(
      Uri.parse('${ApiConfig.baseUrl}/auth/otp/request'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'phone': phone}),
    ).timeout(const Duration(seconds: 15));

    if (res.statusCode != 200) throw Exception('Erreur OTP');
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    return body['mock'] as String?;
  }

  Future<void> verifyOtp(String phone, String code) async {
    final res = await http.post(
      Uri.parse('${ApiConfig.baseUrl}/auth/otp/verify'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'phone': phone, 'code': code}),
    ).timeout(const Duration(seconds: 15));

    if (res.statusCode != 200) throw Exception('Code invalide');
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    _token = body['token'] as String;
    _user = body['user'] as Map<String, dynamic>?;
    await AuthService.setToken(_token!);
    notifyListeners();
  }

  Future<void> logout() async {
    _token = null;
    _user = null;
    await AuthService.clearToken();
    notifyListeners();
  }
}
