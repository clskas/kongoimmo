import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../providers/socket_provider.dart';
import '../services/api_client.dart';
import '../services/sync_service.dart';
import '../theme/app_colors.dart';
import '../widgets/api_error_view.dart';
import 'conversation_screen.dart';
import 'login/login_screen.dart';

class ConversationsScreen extends StatefulWidget {
  const ConversationsScreen({super.key});
  @override
  State<StatefulWidget> createState() => _ConversationsScreenState();
}

class _ConversationsScreenState extends State<ConversationsScreen> {
  final _api = ApiClient();
  List<dynamic>? _conversations;
  String? _error;
  bool _loading = true;
  bool _offline = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final socket = context.read<SocketProvider>();
    socket.socket?.on('conversation:updated', _onConversationUpdated);
  }

  void _onConversationUpdated(dynamic _) => _load();

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
      _offline = false;
    });
    try {
      await SyncService.flushOutbox();
      final data = await _api.getConversations();
      if (mounted) {
        setState(() {
          _conversations = data;
          _loading = false;
        });
      }
    } on ApiException catch (e) {
      if (mounted) {
        setState(() {
          _error = e.message;
          _loading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = e.toString();
          _loading = false;
          _offline = true;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    if (!auth.isAuthenticated) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Text('Connectez-vous pour accéder au chat'),
            const SizedBox(height: 12),
            ElevatedButton(
              onPressed: () => Navigator.of(context).push(
                MaterialPageRoute(builder: (_) => const LoginScreen()),
              ),
              child: const Text('Connexion'),
            ),
          ],
        ),
      );
    }

    if (_loading) return const Center(child: CircularProgressIndicator());
    if (_error != null) return ApiErrorView(message: _error!, onRetry: _load);
    if (_conversations == null || _conversations!.isEmpty) {
      return Center(
        child: Text(
          'Aucune conversation',
          style: TextStyle(color: Colors.grey[600], fontSize: 14),
        ),
      );
    }

    return Column(
      children: [
        if (_offline)
          Container(
            width: double.infinity,
            color: AppColors.cream,
            padding: const EdgeInsets.all(8),
            child: const Text(
              'Mode hors ligne — conversations en cache',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 11, color: AppColors.earth),
            ),
          ),
        Expanded(
          child: RefreshIndicator(
            onRefresh: _load,
            child: ListView.separated(
              padding: const EdgeInsets.all(12),
              itemCount: _conversations!.length,
              separatorBuilder: (_, __) => const Divider(height: 1),
              itemBuilder: (ctx, i) {
                final c = _conversations![i] as Map<String, dynamic>;
                final name = (c['other_user_name'] as String?) ??
                    ((c['participants'] as List?)?.isNotEmpty == true
                        ? ((c['participants'] as List).first as Map)['full_name'] as String?
                        : null) ??
                    c['property_title'] as String? ??
                    'Conversation';
                final initials = (c['other_user_initials'] as String?) ??
                    (name.isNotEmpty ? name[0].toUpperCase() : '?');
                final last = c['last_message'];
                String preview = '';
                String? when;
                if (last is Map) {
                  preview = (last['body'] as String?) ?? '';
                  when = last['created_at']?.toString();
                } else if (last is String) {
                  preview = last;
                  when = c['last_message_at']?.toString();
                }
                return ListTile(
                  leading: CircleAvatar(
                    backgroundColor: AppColors.cream,
                    child: Text(initials.length > 2 ? initials.substring(0, 2) : initials),
                  ),
                  title: Text(name,
                      style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                  subtitle: Text(
                    preview,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontSize: 11),
                  ),
                  trailing: when != null
                      ? Text(
                          when.length >= 10 ? when.substring(0, 10) : when,
                          style: const TextStyle(fontSize: 9, color: Colors.grey),
                        )
                      : null,
                  onTap: () => Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => ConversationScreen(
                        conversationId: c['id'] as String,
                        title: name,
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
        ),
      ],
    );
  }
}
