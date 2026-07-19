import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../providers/socket_provider.dart';
import '../services/api_client.dart';

class ConversationScreen extends StatefulWidget {
  final String conversationId;
  final String title;
  const ConversationScreen({super.key, required this.conversationId, required this.title});
  @override
  State<StatefulWidget> createState() => _ConversationScreenState();
}

class _ConversationScreenState extends State<ConversationScreen> {
  final _api = ApiClient();
  final _ctrl = TextEditingController();
  final _scrollCtrl = ScrollController();
  List<Map<String, dynamic>> _messages = [];
  bool _loading = true;
  bool _sending = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final data = await _api.getMessages(widget.conversationId);
      if (mounted) {
        setState(() {
          _messages = data.cast<Map<String, dynamic>>();
          _loading = false;
        });
        WidgetsBinding.instance.addPostFrameCallback((_) => _scrollDown());
      }
    } catch (_) {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final socket = context.read<SocketProvider>();
    if (socket.connected) {
      socket.joinConversation(widget.conversationId);
      socket.socket?.on('message:new', _onMessage);
    }
  }

  void _onMessage(dynamic data) {
    if (!mounted) return;
    final msg = data as Map<String, dynamic>;
    if (msg['conversation_id'] == widget.conversationId) {
      setState(() => _messages.add(msg));
      WidgetsBinding.instance.addPostFrameCallback((_) => _scrollDown());
    }
  }

  @override
  void dispose() {
    try {
      final socket = context.read<SocketProvider>();
      socket.socket?.off('message:new', _onMessage);
      socket.leaveConversation(widget.conversationId);
    } catch (_) {}
    _ctrl.dispose();
    _scrollCtrl.dispose();
    super.dispose();
  }

  void _scrollDown() {
    if (_scrollCtrl.hasClients) _scrollCtrl.animateTo(_scrollCtrl.position.maxScrollExtent, duration: const Duration(milliseconds: 200), curve: Curves.easeOut);
  }

  Future<void> _send() async {
    final body = _ctrl.text.trim();
    if (body.isEmpty) return;
    setState(() => _sending = true);
    final userId = context.read<AuthProvider>().user?['id'];
    try {
      final msg = await _api.sendMessage(widget.conversationId, body);
      if (mounted) {
        setState(() {
          _messages.add({
            ...msg,
            'sender_id': msg['sender_id'] ?? userId,
          });
          _ctrl.clear();
        });
        WidgetsBinding.instance.addPostFrameCallback((_) => _scrollDown());
      }
    } catch (_) {}
    if (mounted) setState(() => _sending = false);
  }

  @override
  Widget build(BuildContext context) {
    final userId = context.read<AuthProvider>().user?['id'] as String?;
    final connected = context.watch<SocketProvider>().connected;
    return Scaffold(
      appBar: AppBar(
        title: Row(children: [
          if (!connected) const Icon(Icons.cloud_off, size: 14, color: Colors.red),
          const SizedBox(width: 4),
          Text(widget.title, style: const TextStyle(fontSize: 14)),
        ]),
      ),
      body: Column(children: [
        Expanded(
          child: _loading
              ? const Center(child: CircularProgressIndicator())
              : _messages.isEmpty
                  ? Center(child: Text('Aucun message', style: TextStyle(color: Colors.grey[600])))
                  : ListView.builder(
                      controller: _scrollCtrl,
                      padding: const EdgeInsets.all(12),
                      itemCount: _messages.length,
                      itemBuilder: (ctx, i) {
                        final m = _messages[i];
                        final isMe = m['sender_id'] == userId;
                        return Align(
                          alignment: isMe ? Alignment.centerRight : Alignment.centerLeft,
                          child: Container(
                            margin: const EdgeInsets.only(bottom: 6),
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                            decoration: BoxDecoration(
                              color: isMe ? const Color(0xFFD4AF37) : const Color(0xFFF5F0E8),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.75),
                            child: Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                              Text(m['body'] ?? '', style: TextStyle(fontSize: 13, color: isMe ? Colors.white : Colors.black87)),
                              const SizedBox(height: 2),
                              Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  if (m['pending'] == true)
                                    Padding(
                                      padding: const EdgeInsets.only(right: 4),
                                      child: Text('⏳ hors ligne',
                                          style: TextStyle(fontSize: 8, color: isMe ? Colors.white70 : Colors.grey)),
                                    ),
                                  Text(
                                    (m['created_at']?.toString().length ?? 0) >= 16
                                        ? m['created_at'].toString().substring(11, 16)
                                        : '',
                                    style: TextStyle(fontSize: 9, color: isMe ? Colors.white70 : Colors.grey),
                                  ),
                                ],
                              ),
                            ]),
                          ),
                        );
                      },
                    ),
        ),
        Padding(
          padding: const EdgeInsets.all(8),
          child: Row(children: [
            Expanded(child: TextField(
              controller: _ctrl,
              decoration: const InputDecoration(
                hintText: 'Votre message...',
                hintStyle: TextStyle(fontSize: 13),
                border: OutlineInputBorder(),
                contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              ),
              textInputAction: TextInputAction.send,
              onSubmitted: (_) => _send(),
            )),
            const SizedBox(width: 8),
            IconButton(
              icon: _sending ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2)) : const Icon(Icons.send),
              onPressed: _sending ? null : _send,
            ),
          ]),
        ),
      ]),
    );
  }
}
