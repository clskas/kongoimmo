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
        final token = auth.isAuthenticated ? auth.token : null;
        // Jamais pendant le build : connect/disconnect notifient les écouteurs.
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (token != null) {
            socket.connect(token);
          } else {
            socket.disconnect();
          }
        });
        return child;
      },
    );
  }
}
