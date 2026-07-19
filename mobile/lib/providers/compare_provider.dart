import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

class CompareProvider extends ChangeNotifier {
  Set<String> _ids = {};

  Set<String> get ids => Set.unmodifiable(_ids);
  int get count => _ids.length;

  CompareProvider() { _load(); }

  Future<void> _load() async {
    final prefs = await SharedPreferences.getInstance();
    final stored = prefs.getStringList('kongocompare') ?? [];
    _ids = stored.toSet();
    notifyListeners();
  }

  Future<void> _save() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setStringList('kongocompare', _ids.toList());
  }

  bool has(String id) => _ids.contains(id);

  Future<void> toggle(String id) async {
    if (_ids.contains(id)) { _ids.remove(id); } else { _ids.add(id); }
    await _save();
    notifyListeners();
  }

  Future<void> clear() async {
    _ids.clear();
    await _save();
    notifyListeners();
  }
}
