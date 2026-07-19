import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../providers/socket_provider.dart';
import '../services/api_client.dart';
import '../widgets/api_error_view.dart';
import 'conversation_screen.dart';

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

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final socket = context.read<SocketProvider>();
    if (socket.connected) {
      socket.socket?.on('conversation:updated', _onConversationUpdated);
    }
  }

  void _onConversationUpdated(dynamic _) => _load();

  Future<void> _load() async {
    setState(() { _loading = true; _error = null; });
    try {
      final data = await _api.getConversations();
      if (mounted) setState(() { _conversations = data; _loading = false; });
    } on ApiException catch (e) {
      if (mounted) setState(() { _error = e.message; _loading = false; });
    } catch (e) {
      if (mounted) setState(() { _error = e.toString(); _loading = false; });
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const Center(child: CircularProgressIndicator());
    if (_error != null) return ApiErrorView(message: _error!, onRetry: _load);
    if (_conversations == null || _conversations!.isEmpty) {
      return Center(child: Text('Aucune conversation', style: TextStyle(color: Colors.grey[600], fontSize: 14)));
    }
    return RefreshIndicator(
      onRefresh: _load,
      child: ListView.separated(
        padding: const EdgeInsets.all(12),
        itemCount: _conversations!.length,
        separatorBuilder: (_, __) => const Divider(height: 1),
        itemBuilder: (ctx, i) {
          final c = _conversations![i] as Map<String, dynamic>;
          final other = (c['participants'] as List?)?.firstWhere(
            (p) => (p as Map<String, dynamic>)['id'] != context.read<AuthProvider>().user?['id'],
            orElse: () => c['participants']?[0],
          ) as Map<String, dynamic>?;
          final name = other?['full_name'] ?? other?['name'] ?? 'Inconnu';
          final lastMsg = c['last_message'] as Map<String, dynamic>?;
          return ListTile(
            leading: CircleAvatar(child: Text((name as String)[0].toUpperCase())),
            title: Text(name, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
            subtitle: Text(lastMsg?['body'] ?? '', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 11)),
            trailing: lastMsg != null ? Text(lastMsg['created_at']?.toString().substring(0, 10) ?? '', style: const TextStyle(fontSize: 9, color: Colors.grey)) : null,
            onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => ConversationScreen(conversationId: c['id'] as String, title: name))),
          );
        },
      ),
    );
  }
}
