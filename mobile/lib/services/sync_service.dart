import 'dart:convert';
import 'package:http/http.dart' as http;
import '../config/api_config.dart';
import 'auth_service.dart';
import 'offline_cache.dart';

/// Synchronise la file d'attente offline (messages, etc.) quand le réseau revient.
class SyncService {
  static Future<int> flushOutbox() async {
    final token = await AuthService.getToken();
    if (token == null) return 0;

    final box = await OfflineCache.getOutbox();
    if (box.isEmpty) return 0;

    final remaining = <Map<String, dynamic>>[];
    var flushed = 0;

    for (final action in box) {
      try {
        final type = action['type'] as String?;
        if (type == 'send_message') {
          final convId = action['conversationId'] as String;
          final body = action['body'] as String;
          final res = await http
              .post(
                Uri.parse(
                    '${ApiConfig.baseUrl}/conversations/$convId/messages'),
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': 'Bearer $token',
                },
                body: jsonEncode({'body': body}),
              )
              .timeout(const Duration(seconds: 20));
          if (res.statusCode >= 200 && res.statusCode < 300) {
            flushed++;
            continue;
          }
          // Refus définitif (ex. 403 utilisateur bloqué, 404 conversation supprimée) : on abandonne.
          if (res.statusCode == 403 || res.statusCode == 404) continue;
        }
        remaining.add(action);
      } catch (_) {
        remaining.add(action);
      }
    }

    await OfflineCache.setOutbox(remaining);
    return flushed;
  }
}
