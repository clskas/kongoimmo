import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../providers/socket_provider.dart';

class SocketLifecycle extends StatelessWidget {
  final Widget child;
  const SocketLifecycle({super.key, required this.child});

  @override
  Widget build(BuildContext context) {
    return Consumer2<AuthProvider, SocketProvider>(
      builder: (ctx, auth, socket, _) {
        if (auth.isAuthenticated && auth.token != null) {
          if (!socket.connected) socket.connect(auth.token!);
        } else {
          if (socket.connected) socket.disconnect();
        }
        return child;
      },
    );
  }
}
