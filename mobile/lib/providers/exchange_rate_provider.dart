import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';
import '../config/api_config.dart';
import '../utils/format.dart';

class ExchangeRateProvider extends ChangeNotifier {
  double _rate = kDefaultUsdCdfRate;
  bool _loading = true;

  double get rate => _rate;
  bool get loading => _loading;

  Future<void> init() async {
    try {
      final res = await http
          .get(Uri.parse('${ApiConfig.baseUrl}/exchange-rate'))
          .timeout(const Duration(seconds: 10));
      if (res.statusCode == 200) {
        final body = jsonDecode(res.body) as Map<String, dynamic>;
        final r = (body['rate'] as num?)?.toDouble();
        if (r != null && r > 0) _rate = r;
      }
    } catch (_) {
      /* keep default */
    }
    _loading = false;
    notifyListeners();
  }
}
