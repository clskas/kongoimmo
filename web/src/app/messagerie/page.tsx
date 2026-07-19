"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/Button";
import { useAuth } from "@/contexts/AuthContext";
import { useSocket } from "@/contexts/SocketContext";
import { getConversations, deleteConversation } from "@/lib/api";
import type { Conversation } from "@/lib/types";

export default function MessageriePage() {
  const { token, isAuthenticated } = useAuth();
  const { socket, connected } = useSocket();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(() => {
    if (!token) { setLoading(false); return; }
    getConversations(token)
      .then(setConversations)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => { fetch(); }, [fetch]);

  useEffect(() => {
    if (!socket) return;
    socket.on("conversation:updated", fetch);
    return () => { socket.off("conversation:updated", fetch); };
  }, [socket, fetch]);

  const handleDelete = useCallback(async (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    if (!token || !confirm("Supprimer cette conversation ?")) return;
    try { await deleteConversation(token, id); setConversations(prev => prev.filter(c => c.id !== id)); }
    catch { alert("Erreur lors de la suppression"); }
  }, [token]);

  if (!isAuthenticated) {
    return (
      <AppShell title="Messagerie">
        <p className="text-sm text-gray-500">Connectez-vous pour accéder à vos messages.</p>
        <Link href="/login?redirect=/messagerie"><Button>Se connecter</Button></Link>
      </AppShell>
    );
  }

  return (
    <AppShell title="Messagerie">
      {!connected && <div className="mb-2 text-[9px] text-red-400">⚠️ Déconnecté</div>}
      {loading ? (
        <p className="text-sm text-gray-400">Chargement...</p>
      ) : conversations.length === 0 ? (
        <p className="text-sm text-gray-500">Aucune conversation.</p>
      ) : (
        <div className="space-y-2">
          {conversations.map((c) => (
            <Link key={c.id} href={`/messagerie/${c.id}`}>
              <div className="group rounded-card border border-sand p-3 hover:bg-cream relative">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-cream text-xs font-bold text-gold">
                    {c.other_user_initials || "?"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold truncate">{c.other_user_name || "Utilisateur"}</div>
                    <div className="text-[10px] text-gray-500 truncate">{c.last_message || "Aucun message"}</div>
                  </div>
                  {c.last_message_at && (
                    <div className="text-[9px] text-gray-400">{new Date(c.last_message_at).toLocaleDateString()}</div>
                  )}
                </div>
                <button onClick={(e) => handleDelete(e, c.id)} className="absolute top-1 right-1 hidden group-hover:flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-white text-[8px]">✕</button>
              </div>
            </Link>
          ))}
        </div>
      )}
    </AppShell>
  );
}
