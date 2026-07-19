import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';

/// Cache local pour mode offline (RDC — réseaux intermittents).
class OfflineCache {
  static const _prefix = 'kongo_offline_';
  static const _queueKey = 'kongo_offline_outbox';

  static Future<void> putJson(String key, Object data) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('$_prefix$key', jsonEncode({
      'savedAt': DateTime.now().toIso8601String(),
      'data': data,
    }));
  }

  static Future<T?> getJson<T>(String key) async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString('$_prefix$key');
    if (raw == null) return null;
    try {
      final map = jsonDecode(raw) as Map<String, dynamic>;
      return map['data'] as T?;
    } catch (_) {
      return null;
    }
  }

  static Future<List<Map<String, dynamic>>> getOutbox() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_queueKey);
    if (raw == null) return [];
    try {
      final list = jsonDecode(raw) as List<dynamic>;
      return list.cast<Map<String, dynamic>>();
    } catch (_) {
      return [];
    }
  }

  static Future<void> enqueue(Map<String, dynamic> action) async {
    final box = await getOutbox();
    box.add({
      ...action,
      'id': DateTime.now().millisecondsSinceEpoch.toString(),
      'createdAt': DateTime.now().toIso8601String(),
    });
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_queueKey, jsonEncode(box));
  }

  static Future<void> setOutbox(List<Map<String, dynamic>> box) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_queueKey, jsonEncode(box));
  }

  static Future<void> clearAll() async {
    final prefs = await SharedPreferences.getInstance();
    final keys = prefs.getKeys().where((k) => k.startsWith(_prefix) || k == _queueKey);
    for (final k in keys) {
      await prefs.remove(k);
    }
  }
}
