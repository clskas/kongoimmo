import 'dart:convert';
import 'package:crypto/crypto.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// PIN local (hash) — évite un SMS OTP à chaque ouverture de l'app.
class PinService {
  static const _pinHashKey = 'kongoimmo_pin_hash';
  static const _pinSaltKey = 'kongoimmo_pin_salt';
  static const _unlockedKey = 'kongoimmo_pin_unlocked_session';

  static Future<bool> hasPin() async {
    final prefs = await SharedPreferences.getInstance();
    return (prefs.getString(_pinHashKey) ?? '').isNotEmpty;
  }

  static Future<void> setPin(String pin) async {
    if (pin.length < 4 || pin.length > 6 || int.tryParse(pin) == null) {
      throw ArgumentError('PIN invalide (4 à 6 chiffres)');
    }
    final prefs = await SharedPreferences.getInstance();
    final salt = DateTime.now().millisecondsSinceEpoch.toString();
    final hash = _hash(pin, salt);
    await prefs.setString(_pinSaltKey, salt);
    await prefs.setString(_pinHashKey, hash);
    await prefs.setBool(_unlockedKey, true);
  }

  static Future<bool> verifyPin(String pin) async {
    final prefs = await SharedPreferences.getInstance();
    final salt = prefs.getString(_pinSaltKey) ?? '';
    final expected = prefs.getString(_pinHashKey) ?? '';
    if (expected.isEmpty) return false;
    final ok = _hash(pin, salt) == expected;
    if (ok) await prefs.setBool(_unlockedKey, true);
    return ok;
  }

  static Future<bool> isSessionUnlocked() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getBool(_unlockedKey) ?? false;
  }

  static Future<void> lockSession() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_unlockedKey, false);
  }

  static Future<void> unlockSession() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_unlockedKey, true);
  }

  static Future<void> clear() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_pinHashKey);
    await prefs.remove(_pinSaltKey);
    await prefs.remove(_unlockedKey);
  }

  static String _hash(String pin, String salt) {
    return sha256.convert(utf8.encode('$salt::$pin::kongoimmo')).toString();
  }
}
