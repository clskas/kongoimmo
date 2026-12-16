import 'package:flutter/foundation.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;
import 'package:socket_io_client/socket_io_client.dart';
import '../config/api_config.dart';

class SocketProvider extends ChangeNotifier {
  io.Socket? _socket;
  String? _token;
  bool _connected = false;

  io.Socket? get socket => _socket;
  bool get connected => _connected;

  /// Idempotent : ne recrée pas la connexion si elle existe déjà pour ce jeton.
  void connect(String token) {
    if (_socket != null && _token == token) return;
    disconnect();
    _token = token;
    _socket = io.io(
      ApiConfig.baseUrl,
      OptionBuilder()
          .setAuth({'token': token})
          .setTransports(['websocket'])
          .enableForceNew()
          .build(),
    );
    _socket?.on('connect', (_) { _connected = true; notifyListeners(); });
    _socket?.on('disconnect', (_) { _connected = false; notifyListeners(); });
    _socket?.connect();
  }

  void disconnect() {
    if (_socket == null && !_connected) return;
    _socket?.disconnect();
    _socket = null;
    _token = null;
    _connected = false;
    notifyListeners();
  }

  void joinConversation(String convId) {
    _socket?.emit('join:conversation', convId);
  }

  void leaveConversation(String convId) {
    _socket?.emit('leave:conversation', convId);
  }

  @override
  void dispose() {
    disconnect();
    super.dispose();
  }
}
