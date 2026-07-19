import 'package:flutter/foundation.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;
import 'package:socket_io_client/socket_io_client.dart';
import '../config/api_config.dart';

class SocketProvider extends ChangeNotifier {
  io.Socket? _socket;
  bool _connected = false;

  io.Socket? get socket => _socket;
  bool get connected => _connected;

  void connect(String token) {
    disconnect();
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
    _socket?.disconnect();
    _socket = null;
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
