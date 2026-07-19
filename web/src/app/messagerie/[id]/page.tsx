"use client";
import { useEffect, useState, useRef, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/Button";
import { RequireAuth } from "@/components/RequireAuth";
import { useAuth } from "@/contexts/AuthContext";
import { useSocket } from "@/contexts/SocketContext";
import { getMessages, sendMessage, deleteMessage } from "@/lib/api";
import type { Message } from "@/lib/types";

export default function ConversationPage() {
  const { id } = useParams<{ id: string }>();
  const { token, user } = useAuth();
  const { socket, connected } = useSocket();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMsg, setNewMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    getMessages(token, id)
      .then(setMessages)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token, id]);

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
    } catch { /* ignore */ }
    setSending(false);
  }, [token, id, newMsg]);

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
      <Link href="/messagerie" className="text-[10px] text-gold">← Retour</Link>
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
    </AppShell>
    </RequireAuth>
  );
}
