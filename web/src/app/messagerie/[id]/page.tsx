"use client";
import { useEffect, useState, useRef, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/Button";
import { RequireAuth } from "@/components/RequireAuth";
import { useAuth } from "@/contexts/AuthContext";
import { useSocket } from "@/contexts/SocketContext";
import { getMessages, sendMessage, deleteMessage, getConversation, blockUser, unblockUser, createReport } from "@/lib/api";
import type { ConversationDetail, Message } from "@/lib/types";

export default function ConversationPage() {
  const { id } = useParams<{ id: string }>();
  const { token, user } = useAuth();
  const { socket, connected } = useSocket();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMsg, setNewMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [peer, setPeer] = useState<ConversationDetail | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    getMessages(token, id)
      .then(setMessages)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token, id]);

  const loadPeer = useCallback(() => {
    if (!token) return;
    getConversation(token, id).then(setPeer).catch(() => {});
  }, [token, id]);

  useEffect(() => { loadPeer(); }, [loadPeer]);

  const handleToggleBlock = useCallback(async () => {
    setMenuOpen(false);
    if (!token || !peer?.other_user_id) return;
    const name = peer.other_user_name;
    if (!peer.blocked_by_me && !window.confirm(
      `Bloquer ${name} ? Vous ne pourrez plus échanger de messages avec cette personne, et elle ne pourra plus vous contacter. Vous pourrez la débloquer à tout moment.`,
    )) return;
    try {
      if (peer.blocked_by_me) await unblockUser(token, peer.other_user_id);
      else await blockUser(token, peer.other_user_id);
      setPeer({ ...peer, blocked_by_me: !peer.blocked_by_me });
      setNotice(peer.blocked_by_me ? `${name} est débloqué.` : `${name} est bloqué.`);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Action impossible, réessayez.");
    }
  }, [token, peer]);

  const handleReport = useCallback(async (reason: "scam" | "other") => {
    setMenuOpen(false);
    if (!token || !peer?.other_user_id) return;
    try {
      await createReport(token, {
        reportedUserId: peer.other_user_id,
        reason,
        description: `Signalé depuis la conversation ${id}`,
      });
      setNotice("Merci, notre équipe de modération va examiner ce signalement.");
    } catch {
      setNotice("Signalement impossible, réessayez.");
    }
  }, [token, peer, id]);

  useEffect(() => {
    if (!socket || !id) return;
    socket.emit("join:conversation", id);
    const handler = (msg: Message) => {
      if (msg.conversation_id === id) setMessages(prev => prev.find(m => m.id === msg.id) ? prev : [...prev, msg]);
    };
    const delHandler = ({ id: deletedId }: { id: string }) => setMessages(prev => prev.filter(m => m.id !== deletedId));
    socket.on("message:new", handler);
    socket.on("message:deleted", delHandler);
    return () => { socket.emit("leave:conversation", id); socket.off("message:new", handler); socket.off("message:deleted", delHandler); };
  }, [socket, id]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const handleSend = useCallback(async () => {
    if (!token || !newMsg.trim()) return;
    setSending(true);
    try {
      const msg = await sendMessage(token, id, newMsg.trim());
      setMessages((prev) => [...prev, msg]);
      setNewMsg("");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Envoi impossible.");
      loadPeer();
    }
    setSending(false);
  }, [token, id, newMsg, loadPeer]);

  const handleDelete = useCallback(async (messageId: string) => {
    if (!token) return;
    try {
      await deleteMessage(token, id, messageId);
      setMessages(prev => prev.filter(m => m.id !== messageId));
    } catch { /* ignore */ }
  }, [token, id]);

  return (
    <RequireAuth>
    <AppShell title="Discussion" showNav={false}>
      <div className="flex items-center justify-between">
        <Link href="/messagerie" className="text-[10px] text-gold">← Retour</Link>
        {peer?.other_user_id && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Options de la conversation"
              aria-expanded={menuOpen}
              className="rounded px-2 text-base leading-none text-gray-500 hover:text-ink"
            >
              ⋮
            </button>
            {menuOpen && (
              <div className="absolute right-0 z-10 mt-1 w-48 rounded-card border border-sand bg-white py-1 text-xs shadow">
                <button type="button" onClick={handleToggleBlock} className="block w-full px-3 py-2 text-left hover:bg-cream">
                  {peer.blocked_by_me ? "Débloquer" : "Bloquer cet utilisateur"}
                </button>
                <div className="mt-1 border-t border-sand px-3 pt-2 pb-1 text-[10px] text-gray-500">Signaler</div>
                <button type="button" onClick={() => handleReport("scam")} className="block w-full px-3 py-2 text-left hover:bg-cream">
                  Arnaque ou demande d&apos;argent
                </button>
                <button type="button" onClick={() => handleReport("other")} className="block w-full px-3 py-2 text-left hover:bg-cream">
                  Harcèlement ou autre
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      {notice && <div role="status" className="mt-1 text-[10px] text-gray-600">{notice}</div>}
      {!connected && <div className="mt-1 text-[9px] text-red-400">⚠️ Déconnecté</div>}
      <div className="mt-2 flex flex-col gap-2 max-h-[60vh] overflow-y-auto px-1">
        {loading ? (
          <p className="text-sm text-gray-400">Chargement...</p>
        ) : messages.length === 0 ? (
          <p className="text-sm text-gray-500">Aucun message. Envoyez-en un !</p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={`flex group ${m.sender_id === user?.id ? "justify-end" : "justify-start"}`}>
              <div className="relative">
                <div className={`rounded-xl px-3 py-2 max-w-[80%] text-xs ${
                  m.sender_id === user?.id ? "bg-gold text-white" : "bg-cream text-ink"
                }`}>
                  <div>{m.body}</div>
                  <div className="text-[9px] mt-0.5 opacity-70">
                    {new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </div>
                </div>
                {m.sender_id === user?.id && (
                  <button onClick={() => handleDelete(m.id)} className="absolute -top-1.5 -right-1.5 hidden group-hover:flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-white text-[8px]">✕</button>
                )}
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
      {peer && (peer.blocked_by_me || peer.blocked_me) ? (
        <p className="mt-3 rounded-card bg-cream p-3 text-center text-xs text-gray-600">
          {peer.blocked_by_me
            ? "Vous avez bloqué cet utilisateur. Débloquez-le depuis le menu ⋮ pour lui écrire."
            : "Vous ne pouvez plus répondre à cette conversation."}
        </p>
      ) : (
      <div className="mt-3 flex gap-2">
        <input
          value={newMsg}
          onChange={(e) => setNewMsg(e.target.value)}
          placeholder="Votre message..."
          className="flex-1 rounded-card border border-sand px-3 py-2 text-xs outline-none focus:border-gold"
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
        />
        <Button onClick={handleSend} disabled={sending || !newMsg.trim()}>
          {sending ? "..." : "Envoyer"}
        </Button>
      </div>
      )}
    </AppShell>
    </RequireAuth>
  );
}
