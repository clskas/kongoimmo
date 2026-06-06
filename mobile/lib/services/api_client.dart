import 'dart:convert';

import 'package:http/http.dart' as http;

import '../config/api_config.dart';
import '../models/property.dart';
import '../models/user_verification.dart';
import 'auth_service.dart';

class ApiException implements Exception {
  final String message;
  final int? statusCode;

  const ApiException(this.message, {this.statusCode});

  @override
  String toString() => message;
}

class ApiClient {
  final http.Client _client;

  ApiClient({http.Client? client}) : _client = client ?? http.Client();

  Uri _uri(String path, [Map<String, String>? query]) {
    return Uri.parse('${ApiConfig.baseUrl}$path').replace(queryParameters: query);
  }

  Future<Map<String, String>> _headers({bool auth = false}) async {
    final headers = <String, String>{'Content-Type': 'application/json'};
    if (auth) {
      final token = await AuthService.getToken();
      if (token != null) headers['Authorization'] = 'Bearer $token';
    }
    return headers;
  }

  Future<T> _handleResponse<T>(
    http.Response res,
    T Function(dynamic) parse,
  ) async {
    if (res.statusCode >= 200 && res.statusCode < 300) {
      return parse(jsonDecode(res.body));
    }
    String message = 'Erreur serveur (${res.statusCode})';
    try {
      final body = jsonDecode(res.body) as Map<String, dynamic>;
      message = body['error'] as String? ?? message;
    } catch (_) {}
    throw ApiException(message, statusCode: res.statusCode);
  }

  Future<List<Property>> getProperties({Map<String, String>? filters}) async {
    try {
      final res = await _client
          .get(_uri('/properties', filters), headers: await _headers())
          .timeout(const Duration(seconds: 15));
      return _handleResponse(res, (data) {
        final list = data is Map<String, dynamic> && data['data'] != null
            ? data['data'] as List<dynamic>
            : data as List<dynamic>;
        return list
            .map((e) => Property.fromJson(e as Map<String, dynamic>))
            .toList();
      });
    } on ApiException {
      rethrow;
    } catch (_) {
      throw const ApiException(
        'Impossible de joindre l\'API. Vérifiez que le serveur est démarré.',
      );
    }
  }

  Future<Property> getProperty(String id) async {
    try {
      final res = await _client
          .get(_uri('/properties/$id'), headers: await _headers())
          .timeout(const Duration(seconds: 15));
      return _handleResponse(res, (data) => Property.fromJson(data as Map<String, dynamic>));
    } on ApiException {
      rethrow;
    } catch (_) {
      throw const ApiException(
        'Impossible de joindre l\'API. Vérifiez que le serveur est démarré.',
      );
    }
  }

  Future<UserVerification?> getUserVerification() async {
    final token = await AuthService.getToken();
    if (token == null) return null;

    try {
      final res = await _client
          .get(_uri('/verifications/me'), headers: await _headers(auth: true))
          .timeout(const Duration(seconds: 15));
      return _handleResponse(
        res,
        (data) => UserVerification.fromJson(data as Map<String, dynamic>),
      );
    } catch (_) {
      return null;
    }
  }
}
