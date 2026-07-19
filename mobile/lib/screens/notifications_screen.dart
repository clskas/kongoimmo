import 'package:flutter/material.dart';
import '../services/api_client.dart';
import '../theme/app_colors.dart';
import '../utils/format.dart';

class NotificationsScreen extends StatefulWidget {
  const NotificationsScreen({super.key});
  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  final _api = ApiClient();
  List<dynamic> _notifs = [];
  int _unread = 0;
  bool _loading = true;

  @override
  void initState() { super.initState(); _load(); }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final d = await _api.getNotifications();
      if (!mounted) return;
      setState(() { _notifs = d['notifications'] as List<dynamic>; _unread = d['unreadCount'] as int; _loading = false; });
    } catch (_) { if (mounted) setState(() => _loading = false); }
  }

  String _icon(String type) {
    switch (type) {
      case 'property_approved': return '✅';
      case 'new_message': return '💬';
      case 'visit_request': return '📅';
      case 'visit_accepted': return '✅';
      case 'visit_cancelled': return '❌';
      case 'verification_approved': return '✅';
      default: return '🔔';
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Notifications'),
        actions: _unread > 0
            ? [TextButton(onPressed: () async { try { await _api.markAllNotificationsRead(); _load(); } catch (_) {} }, child: const Text('Tout lire', style: TextStyle(fontSize: 11)))]
            : null,
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: AppColors.gold))
          : _notifs.isEmpty
              ? const Center(child: Text('Aucune notification', style: TextStyle(fontSize: 12, color: Colors.grey)))
              : RefreshIndicator(onRefresh: _load, child: ListView.separated(
                  padding: const EdgeInsets.all(12),
                  itemCount: _notifs.length,
                  separatorBuilder: (_, __) => const Divider(height: 1),
                  itemBuilder: (context, i) {
                    final n = _notifs[i] as Map<String, dynamic>;
                    return ListTile(
                      leading: Text(_icon(n['type'] as String), style: const TextStyle(fontSize: 22)),
                      title: Text(n['title'] as String, style: TextStyle(fontSize: 12, fontWeight: n['is_read'] == true ? FontWeight.normal : FontWeight.w600)),
                      subtitle: n['body'] != null ? Text(n['body'] as String, style: const TextStyle(fontSize: 10), maxLines: 2, overflow: TextOverflow.ellipsis) : null,
                      trailing: Text(formatDateShort(n['created_at'] as String?), style: const TextStyle(fontSize: 9, color: Colors.grey)),
                      tileColor: n['is_read'] == true ? null : AppColors.cream.withValues(alpha: 0.3),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                      onTap: () async {
                        if (n['is_read'] == false) { try { await _api.markNotificationRead(n['id'] as String); _load(); } catch (_) {} }
                      },
                    );
                  },
                )),
    );
  }
}
