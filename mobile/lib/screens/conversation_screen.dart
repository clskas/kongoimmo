import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../providers/socket_provider.dart';
import '../services/api_client.dart';

class ConversationScreen extends StatefulWidget {
  final String conversationId;
  final String title;
  const ConversationScreen(
      {super.key, required this.conversationId, required this.title});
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
  String? _otherUserId;
  String _otherUserName = '';
  bool _blockedByMe = false;
  bool _blockedMe = false;

  @override
  void initState() {
    super.initState();
    _load();
    _loadPeer();
  }

  Future<void> _loadPeer() async {
    try {
      final c = await _api.getConversation(widget.conversationId);
      if (!mounted) return;
      setState(() {
        _otherUserId = c['other_user_id'] as String?;
        _otherUserName = (c['other_user_name'] as String?) ?? widget.title;
        _blockedByMe = c['blocked_by_me'] == true;
        _blockedMe = c['blocked_me'] == true;
      });
    } catch (_) {
      // Hors ligne : le menu Bloquer / Signaler reste masqué.
    }
  }

  void _toast(String text) {
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text)));
    }
  }

  Future<void> _toggleBlock() async {
    final id = _otherUserId;
    if (id == null) return;
    if (!_blockedByMe) {
      final ok = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: Text('Bloquer $_otherUserName ?'),
          content: const Text(
            'Vous ne pourrez plus échanger de messages avec cette personne, '
            'et elle ne pourra plus vous contacter. Vous pourrez la débloquer à tout moment.',
          ),
          actions: [
            TextButton(
                onPressed: () => Navigator.pop(ctx, false),
                child: const Text('Annuler')),
            TextButton(
              onPressed: () => Navigator.pop(ctx, true),
              style: TextButton.styleFrom(foregroundColor: Colors.red),
              child: const Text('Bloquer'),
            ),
          ],
        ),
      );
      if (ok != true) return;
    }
    try {
      if (_blockedByMe) {
        await _api.unblockUser(id);
      } else {
        await _api.blockUser(id);
      }
      if (!mounted) return;
      setState(() => _blockedByMe = !_blockedByMe);
      _toast(_blockedByMe
          ? '$_otherUserName est bloqué'
          : '$_otherUserName est débloqué');
    } catch (e) {
      _toast(e is ApiException ? e.message : 'Action impossible, réessayez');
    }
  }

  Future<void> _report() async {
    final id = _otherUserId;
    if (id == null) return;
    const reasons = {
      'scam': 'Arnaque ou demande d\'argent suspecte',
      'other': 'Harcèlement, propos injurieux ou autre',
    };
    final reason = await showDialog<String>(
      context: context,
      builder: (ctx) => SimpleDialog(
        title: Text('Signaler $_otherUserName'),
        children: [
          for (final e in reasons.entries)
            SimpleDialogOption(
                onPressed: () => Navigator.pop(ctx, e.key),
                child: Text(e.value)),
          SimpleDialogOption(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Annuler')),
        ],
      ),
    );
    if (reason == null) return;
    try {
      await _api.createReport({
        'reportedUserId': id,
        'reason': reason,
        'description':
            'Signalé depuis la conversation ${widget.conversationId}',
      });
      _toast('Merci, notre équipe de modération va examiner ce signalement');
    } catch (_) {
      _toast('Signalement impossible, réessayez');
    }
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
    // didChangeDependencies peut être rappelé : n'écouter qu'une fois.
    if (socket.connected && !_listening) {
      _listening = true;
      socket.joinConversation(widget.conversationId);
      socket.socket?.on('message:new', _onMessage);
    }
  }

  bool _listening = false;

  /// Ajoute un message sauf s'il est déjà affiché (le message envoyé revient
  /// aussi par la connexion temps réel).
  void _addMessage(Map<String, dynamic> msg) {
    final id = msg['id'];
    if (id != null && _messages.any((m) => m['id'] == id)) return;
    _messages.add(msg);
  }

  void _onMessage(dynamic data) {
    if (!mounted) return;
    final msg = Map<String, dynamic>.from(data as Map);
    if (msg['conversation_id'] == widget.conversationId) {
      setState(() => _addMessage(msg));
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
    if (_scrollCtrl.hasClients) {
      _scrollCtrl.animateTo(_scrollCtrl.position.maxScrollExtent,
          duration: const Duration(milliseconds: 200), curve: Curves.easeOut);
    }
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
          _addMessage({
            ...msg,
            'sender_id': msg['sender_id'] ?? userId,
          });
          _ctrl.clear();
        });
        WidgetsBinding.instance.addPostFrameCallback((_) => _scrollDown());
      }
    } on ApiException catch (e) {
      if (e.statusCode == 403) {
        _loadPeer();
      }
      _toast(e.message);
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
          if (!connected)
            const Icon(Icons.cloud_off, size: 14, color: Colors.red),
          const SizedBox(width: 4),
          Text(widget.title, style: const TextStyle(fontSize: 14)),
        ]),
        actions: [
          if (_otherUserId != null)
            PopupMenuButton<String>(
              tooltip: 'Options',
              onSelected: (v) => v == 'block' ? _toggleBlock() : _report(),
              itemBuilder: (_) => [
                PopupMenuItem(
                  value: 'block',
                  child: Text(
                      _blockedByMe ? 'Débloquer' : 'Bloquer cet utilisateur'),
                ),
                const PopupMenuItem(value: 'report', child: Text('Signaler')),
              ],
            ),
        ],
      ),
      body: Column(children: [
        Expanded(
          child: _loading
              ? const Center(child: CircularProgressIndicator())
              : _messages.isEmpty
                  ? Center(
                      child: Text('Aucun message',
                          style: TextStyle(color: Colors.grey[600])))
                  : ListView.builder(
                      controller: _scrollCtrl,
                      padding: const EdgeInsets.all(12),
                      itemCount: _messages.length,
                      itemBuilder: (ctx, i) {
                        final m = _messages[i];
                        final isMe = m['sender_id'] == userId;
                        return Align(
                          alignment: isMe
                              ? Alignment.centerRight
                              : Alignment.centerLeft,
                          child: Container(
                            margin: const EdgeInsets.only(bottom: 6),
                            padding: const EdgeInsets.symmetric(
                                horizontal: 12, vertical: 8),
                            decoration: BoxDecoration(
                              color: isMe
                                  ? const Color(0xFFD4AF37)
                                  : const Color(0xFFF5F0E8),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            constraints: BoxConstraints(
                                maxWidth:
                                    MediaQuery.of(context).size.width * 0.75),
                            child: Column(
                                crossAxisAlignment: CrossAxisAlignment.end,
                                children: [
                                  Text(m['body'] ?? '',
                                      style: TextStyle(
                                          fontSize: 13,
                                          color: isMe
                                              ? Colors.white
                                              : Colors.black87)),
                                  const SizedBox(height: 2),
                                  Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      if (m['pending'] == true)
                                        Padding(
                                          padding:
                                              const EdgeInsets.only(right: 4),
                                          child: Text('⏳ hors ligne',
                                              style: TextStyle(
                                                  fontSize: 8,
                                                  color: isMe
                                                      ? Colors.white70
                                                      : Colors.grey)),
                                        ),
                                      Text(
                                        (m['created_at']?.toString().length ??
                                                    0) >=
                                                16
                                            ? m['created_at']
                                                .toString()
                                                .substring(11, 16)
                                            : '',
                                        style: TextStyle(
                                            fontSize: 9,
                                            color: isMe
                                                ? Colors.white70
                                                : Colors.grey),
                                      ),
                                    ],
                                  ),
                                ]),
                          ),
                        );
                      },
                    ),
        ),
        if (_blockedByMe || _blockedMe)
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(14),
            color: const Color(0xFFF5F0E8),
            child: Text(
              _blockedByMe
                  ? 'Vous avez bloqué cet utilisateur. Débloquez-le depuis le menu pour lui écrire.'
                  : 'Vous ne pouvez plus répondre à cette conversation.',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 12, color: Colors.grey[700]),
            ),
          )
        else
          Padding(
            padding: const EdgeInsets.all(8),
            child: Row(children: [
              Expanded(
                  child: TextField(
                controller: _ctrl,
                decoration: const InputDecoration(
                  hintText: 'Votre message...',
                  hintStyle: TextStyle(fontSize: 13),
                  border: OutlineInputBorder(),
                  contentPadding:
                      EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                ),
                textInputAction: TextInputAction.send,
                onSubmitted: (_) => _send(),
              )),
              const SizedBox(width: 8),
              IconButton(
                icon: _sending
                    ? const SizedBox(
                        width: 20,
                        height: 20,
                        child: CircularProgressIndicator(strokeWidth: 2))
                    : const Icon(Icons.send),
                onPressed: _sending ? null : _send,
              ),
            ]),
          ),
      ]),
    );
  }
}
