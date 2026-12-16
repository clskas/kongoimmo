import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:http/retry.dart';
import '../config/api_config.dart';
import '../models/property.dart';
import '../models/user_verification.dart';
import 'auth_service.dart';
import 'offline_cache.dart';

class ApiException implements Exception {
  final String message;
  final int? statusCode;
  const ApiException(this.message, {this.statusCode});
  @override
  String toString() => message;
}

class ApiClient {
  final http.Client _client;
  ApiClient({http.Client? client}) : _client = client ?? _ReadRetryClient();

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

  Future<T> _handleResponse<T>(http.Response res, T Function(dynamic) parse) async {
    if (res.statusCode >= 200 && res.statusCode < 300) {
      return parse(jsonDecode(res.body));
    }
    String message = 'Erreur serveur (${res.statusCode})';
    try {
      final body = jsonDecode(res.body) as Map<String, dynamic>;
      // Nest renvoie { message } ; les anciens contrôleurs { error }
      final raw = body['error'] ?? body['message'];
      if (raw is String && raw.isNotEmpty) {
        message = raw;
      } else if (raw is List && raw.isNotEmpty) {
        message = raw.first.toString();
      }
    } catch (_) {}
    throw ApiException(message, statusCode: res.statusCode);
  }

  Future<List<Property>> getProperties({Map<String, String>? filters}) async {
    final cacheKey = 'properties_${filters?.entries.map((e) => '${e.key}=${e.value}').join('&') ?? 'all'}';
    try {
      final res = await _client
          .get(_uri('/properties', filters), headers: await _headers())
          .timeout(const Duration(seconds: 15));
      List<dynamic> rawList = [];
      final list = await _handleResponse(res, (data) {
        rawList = data is Map<String, dynamic> && data['data'] != null
            ? data['data'] as List<dynamic>
            : data as List<dynamic>;
        return rawList.map((e) => Property.fromJson(e as Map<String, dynamic>)).toList();
      });
      await OfflineCache.putJson(cacheKey, rawList);
      return list;
    } on ApiException {
      rethrow;
    } catch (_) {
      final cached = await OfflineCache.getJson<List<dynamic>>(cacheKey);
      if (cached != null) {
        return cached
            .map((e) => Property.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList();
      }
      throw const ApiException('Hors ligne — aucune donnée en cache.');
    }
  }

  Future<Property> getProperty(String id) async {
    try {
      final res = await _client
          .get(_uri('/properties/$id'), headers: await _headers())
          .timeout(const Duration(seconds: 15));
      return _handleResponse(res, (data) => Property.fromJson(data as Map<String, dynamic>));
    } on ApiException { rethrow; } catch (_) {
      throw const ApiException('Impossible de joindre l\'API.');
    }
  }

  Future<UserVerification?> getUserVerification() async {
    final token = await AuthService.getToken();
    if (token == null) return null;
    try {
      final res = await _client
          .get(_uri('/verifications/me'), headers: await _headers(auth: true))
          .timeout(const Duration(seconds: 15));
      return _handleResponse(res, (data) => UserVerification.fromJson(data as Map<String, dynamic>));
    } catch (_) { return null; }
  }

  Future<Map<String, dynamic>> getOwnerDashboard() async {
    final res = await _client
        .get(_uri('/dashboard/owner'), headers: await _headers(auth: true))
        .timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as Map<String, dynamic>);
  }

  Future<List<dynamic>> getEscrowTransactions() async {
    final res = await _client
        .get(_uri('/escrow/transactions'), headers: await _headers(auth: true))
        .timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as List<dynamic>);
  }

  Future<Map<String, dynamic>> createEscrowTransaction(Map<String, dynamic> body) async {
    final res = await _client
        .post(_uri('/escrow/transactions'), headers: await _headers(auth: true), body: jsonEncode(body))
        .timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as Map<String, dynamic>);
  }

  Future<Map<String, dynamic>> advanceEscrow(String id) async {
    final res = await _client
        .post(_uri('/escrow/transactions/$id/advance'), headers: await _headers(auth: true))
        .timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as Map<String, dynamic>);
  }

  Future<Map<String, dynamic>> createProperty(Map<String, dynamic> data) async {
    final res = await _client
        .post(_uri('/properties'), headers: await _headers(auth: true), body: jsonEncode(data))
        .timeout(const Duration(seconds: 15));
    return _handleResponse(res, (d) => d as Map<String, dynamic>);
  }

  Future<List<dynamic>> getConversations() async {
    try {
      final res = await _client
          .get(_uri('/conversations'), headers: await _headers(auth: true))
          .timeout(const Duration(seconds: 15));
      final list = await _handleResponse(res, (data) => data as List<dynamic>);
      await OfflineCache.putJson('conversations', list);
      return list;
    } catch (_) {
      final cached = await OfflineCache.getJson<List<dynamic>>('conversations');
      if (cached != null) return cached;
      rethrow;
    }
  }

  Future<Map<String, dynamic>> createConversation(String recipientId, {String? propertyId}) async {
    final res = await _client
        .post(_uri('/conversations'), headers: await _headers(auth: true),
          body: jsonEncode({'recipientId': recipientId, 'propertyId': propertyId}))
        .timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as Map<String, dynamic>);
  }

  Future<List<dynamic>> getMessages(String conversationId) async {
    try {
      final res = await _client
          .get(_uri('/conversations/$conversationId/messages'), headers: await _headers(auth: true))
          .timeout(const Duration(seconds: 15));
      final list = await _handleResponse(res, (data) => data as List<dynamic>);
      await OfflineCache.putJson('messages_$conversationId', list);
      return list;
    } catch (_) {
      final cached = await OfflineCache.getJson<List<dynamic>>('messages_$conversationId');
      if (cached != null) return cached;
      rethrow;
    }
  }

  Future<Map<String, dynamic>> sendMessage(String conversationId, String body) async {
    try {
      final res = await _client
          .post(_uri('/conversations/$conversationId/messages'), headers: await _headers(auth: true),
            body: jsonEncode({'body': body}))
          .timeout(const Duration(seconds: 15));
      return _handleResponse(res, (data) => data as Map<String, dynamic>);
    } on ApiException {
      // Refus du serveur (ex. utilisateur bloqué) : ne pas mettre en file hors ligne.
      rethrow;
    } catch (_) {
      await OfflineCache.enqueue({
        'type': 'send_message',
        'conversationId': conversationId,
        'body': body,
      });
      return {
        'id': 'local_${DateTime.now().millisecondsSinceEpoch}',
        'conversation_id': conversationId,
        'body': body,
        'pending': true,
        'created_at': DateTime.now().toIso8601String(),
      };
    }
  }

  /// Interlocuteur et état du blocage d'une conversation.
  Future<Map<String, dynamic>> getConversation(String conversationId) async {
    final res = await _client
        .get(_uri('/conversations/$conversationId'), headers: await _headers(auth: true))
        .timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as Map<String, dynamic>);
  }

  Future<void> blockUser(String userId) async {
    final res = await _client
        .post(_uri('/blocks'), headers: await _headers(auth: true), body: jsonEncode({'userId': userId}))
        .timeout(const Duration(seconds: 15));
    await _handleResponse(res, (data) => data);
  }

  Future<void> unblockUser(String userId) async {
    final res = await _client
        .delete(_uri('/blocks/$userId'), headers: await _headers(auth: true))
        .timeout(const Duration(seconds: 15));
    await _handleResponse(res, (data) => data);
  }

  Future<void> addFavorite(String propertyId) async {
    final res = await _client
        .post(_uri('/favorites'), headers: await _headers(auth: true),
          body: jsonEncode({'propertyId': propertyId}))
        .timeout(const Duration(seconds: 15));
    await _handleResponse(res, (data) => data);
  }

  Future<void> removeFavorite(String propertyId) async {
    final res = await _client
        .delete(_uri('/favorites/$propertyId'), headers: await _headers(auth: true))
        .timeout(const Duration(seconds: 15));
    await _handleResponse(res, (data) => data);
  }

  Future<List<dynamic>> getFavorites() async {
    final res = await _client
        .get(_uri('/favorites'), headers: await _headers(auth: true))
        .timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as List<dynamic>);
  }

  Future<void> createReview(Map<String, dynamic> body) async {
    await _client
        .post(_uri('/reviews'), headers: await _headers(auth: true),
          body: jsonEncode(body))
        .timeout(const Duration(seconds: 15));
  }

  Future<void> createReport(Map<String, dynamic> body) async {
    final res = await _client
        .post(_uri('/reports'), headers: await _headers(auth: true),
          body: jsonEncode(body))
        .timeout(const Duration(seconds: 15));
    await _handleResponse(res, (data) => data);
  }

  Future<List<dynamic>> getReviewsForUser(String userId) async {
    final res = await _client
        .get(_uri('/reviews/user/$userId'))
        .timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as List<dynamic>);
  }

  Future<Map<String, dynamic>> getUserProfile() async {
    final res = await _client
        .get(_uri('/users/me'), headers: await _headers(auth: true))
        .timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as Map<String, dynamic>);
  }

  /// Suppression définitive du compte (exigence Google Play / App Store).
  Future<void> deleteAccount() async {
    final res = await _client
        .delete(_uri('/users/me'), headers: await _headers(auth: true))
        .timeout(const Duration(seconds: 20));
    await _handleResponse(res, (_) => null);
  }

  Future<Map<String, dynamic>> updateUserProfile(Map<String, dynamic> body) async {
    final res = await _client
        .put(_uri('/users/me'), headers: await _headers(auth: true), body: jsonEncode(body))
        .timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as Map<String, dynamic>);
  }

  Future<List<dynamic>> getVisitSlots(String propertyId) async {
    final res = await _client.get(_uri('/visits/slots/$propertyId')).timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as List<dynamic>);
  }

  Future<Map<String, dynamic>> bookVisitSlot(String slotId, {String? message}) async {
    final res = await _client
        .post(_uri('/visits/bookings'), headers: await _headers(auth: true),
          body: jsonEncode({'slotId': slotId, 'message': message}))
        .timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as Map<String, dynamic>);
  }

  Future<List<dynamic>> getMyVisitBookings() async {
    final res = await _client
        .get(_uri('/visits/bookings/mine'), headers: await _headers(auth: true))
        .timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as List<dynamic>);
  }

  Future<List<dynamic>> getDocuments() async {
    final res = await _client
        .get(_uri('/documents'), headers: await _headers(auth: true))
        .timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as List<dynamic>);
  }

  Future<Map<String, dynamic>> createDocument(Map<String, dynamic> body) async {
    final res = await _client
        .post(_uri('/documents'), headers: await _headers(auth: true), body: jsonEncode(body))
        .timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as Map<String, dynamic>);
  }

  Future<void> deleteDocument(String id) async {
    await _client.delete(_uri('/documents/$id'), headers: await _headers(auth: true))
        .timeout(const Duration(seconds: 15));
  }

  Future<List<dynamic>> getPriceHistory(String propertyId) async {
    final res = await _client.get(_uri('/price-history/$propertyId')).timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as List<dynamic>);
  }

  Future<List<dynamic>> getCommuneInfo() async {
    final res = await _client.get(_uri('/commune-info')).timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as List<dynamic>);
  }

  Future<Map<String, dynamic>> getCommuneInfoByName(String commune) async {
    final res = await _client.get(_uri('/commune-info/${Uri.encodeComponent(commune)}')).timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as Map<String, dynamic>);
  }

  Future<List<dynamic>> getReceipts() async {
    final res = await _client
        .get(_uri('/receipts'), headers: await _headers(auth: true))
        .timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as List<dynamic>);
  }

  Future<Map<String, dynamic>> createReceipt(Map<String, dynamic> body) async {
    final res = await _client
        .post(_uri('/receipts'), headers: await _headers(auth: true), body: jsonEncode(body))
        .timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as Map<String, dynamic>);
  }

  Future<List<dynamic>> getAdvertisements({String? position}) async {
    final uri = position != null ? _uri('/advertisements?position=$position') : _uri('/advertisements');
    final res = await _client.get(uri).timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as List<dynamic>);
  }

  Future<Map<String, dynamic>> getNotifications() async {
    final res = await _client
        .get(_uri('/notifications'), headers: await _headers(auth: true))
        .timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as Map<String, dynamic>);
  }

  Future<void> markNotificationRead(String id) async {
    await _client.put(_uri('/notifications/$id/read'), headers: await _headers(auth: true))
        .timeout(const Duration(seconds: 15));
  }

  Future<void> markAllNotificationsRead() async {
    await _client.put(_uri('/notifications/read-all'), headers: await _headers(auth: true))
        .timeout(const Duration(seconds: 15));
  }

  Future<List<dynamic>> getMyContracts() async {
    final res = await _client.get(_uri('/rental-contracts/my'), headers: await _headers(auth: true)).timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as List<dynamic>);
  }

  Future<Map<String, dynamic>> signContract(String id) async {
    final res = await _client.put(_uri('/rental-contracts/$id/sign'), headers: await _headers(auth: true)).timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as Map<String, dynamic>);
  }

  Future<List<dynamic>> getMyVisitSlots() async {
    final res = await _client.get(_uri('/visits/my-slots'), headers: await _headers(auth: true)).timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as List<dynamic>);
  }

  Future<Map<String, dynamic>> createVisitSlot(Map<String, dynamic> body) async {
    final res = await _client.post(_uri('/visits/slots'), headers: await _headers(auth: true), body: jsonEncode(body)).timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) => data as Map<String, dynamic>);
  }

  Future<void> deleteVisitSlot(String id) async {
    await _client.delete(_uri('/visits/slots/$id'), headers: await _headers(auth: true)).timeout(const Duration(seconds: 15));
  }

  Future<Map<String, dynamic>> uploadPropertyMedia(
    String filePath, {
    required String propertyId,
    int? durationSeconds,
  }) async {
    final request = http.MultipartRequest('POST', _uri('/uploads/property-media'));
    final headers = await _headers(auth: true);
    headers.remove('Content-Type'); // multipart boundary
    request.headers.addAll(headers);
    request.fields['propertyId'] = propertyId;
    if (durationSeconds != null) {
      request.fields['durationSeconds'] = durationSeconds.toString();
    }
    request.files.add(await http.MultipartFile.fromPath('file', filePath));
    final streamed = await request.send().timeout(const Duration(seconds: 120));
    final res = await http.Response.fromStream(streamed);
    return _handleResponse(res, (data) => data as Map<String, dynamic>);
  }

  @Deprecated('Use uploadPropertyMedia')
  Future<Map<String, dynamic>> uploadPropertyImage(String filePath, {String? propertyId}) async {
    if (propertyId == null) {
      throw const ApiException('propertyId requis pour l\'upload');
    }
    return uploadPropertyMedia(filePath, propertyId: propertyId);
  }

  Future<List<Map<String, dynamic>>> getPropertyMedia(String propertyId) async {
    final res = await _client
        .get(_uri('/properties/$propertyId/images'), headers: await _headers())
        .timeout(const Duration(seconds: 15));
    return _handleResponse(res, (data) {
      final list = data as List<dynamic>;
      return list.map((e) => Map<String, dynamic>.from(e as Map)).toList();
    });
  }

  Future<void> deletePropertyMedia(String propertyId, String mediaId) async {
    final res = await _client
        .delete(_uri('/properties/$propertyId/images/$mediaId'), headers: await _headers(auth: true))
        .timeout(const Duration(seconds: 15));
    if (res.statusCode < 200 || res.statusCode >= 300) {
      await _handleResponse(res, (_) => null);
    }
  }
}

/// Une nouvelle tentative pour les lectures (GET) si la connexion échoue avant
/// toute réponse (ex. connexion persistante déjà fermée par le serveur après
/// inactivité : « Connection closed before full header was received »).
/// Jamais pour les écritures (POST, PUT, DELETE…) : le serveur a pu les traiter.
class _ReadRetryClient extends http.BaseClient {
  final http.Client _inner = http.Client();
  late final http.Client _retry = RetryClient(
    _inner,
    retries: 1,
    when: (_) => false,
    whenError: (e, _) => e is http.ClientException,
    delay: (_) => const Duration(milliseconds: 300),
  );

  @override
  Future<http.StreamedResponse> send(http.BaseRequest request) =>
      request.method == 'GET' ? _retry.send(request) : _inner.send(request);

  @override
  void close() => _inner.close();
}
