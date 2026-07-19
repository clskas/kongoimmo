"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { RequireAuth } from "@/components/RequireAuth";
import { useAuth } from "@/contexts/AuthContext";

type Notification = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link_url: string | null;
  is_read: boolean;
  created_at: string;
};

function NotificationsPage() {
  const { token } = useAuth();
  const [notifs, setNotifs] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const api = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

  const load = async () => {
    if (!token) return;
    const r = await fetch(`${api}/notifications`, { headers: { Authorization: `Bearer ${token}` } });
    const d = await r.json();
    setNotifs(d.notifications);
    setLoading(false);
  };

  useEffect(() => { load(); }, [token]);

  const markAllRead = async () => {
    await fetch(`${api}/notifications/read-all`, { method: "PUT", headers: { Authorization: `Bearer ${token}` } });
    setNotifs(prev => prev.map(n => ({ ...n, is_read: true })));
  };

  const icon = (t: string) => {
    switch (t) {
      case "property_approved": return "✅";
      case "new_message": return "💬";
      case "visit_request": return "📅";
      case "visit_accepted": return "✅";
      case "visit_cancelled": return "❌";
      case "verification_approved": return "✅";
      default: return "🔔";
    }
  };

  return (
    <AppShell title="Notifications">
      <div className="space-y-2">
        {notifs.length > 0 && (
          <button onClick={markAllRead} className="w-full rounded-lg border border-earth/10 py-2 text-[11px] text-gold hover:bg-gold/5 transition-colors">
            Tout marquer comme lu
          </button>
        )}
        {loading && Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="animate-pulse rounded-lg bg-gray-50 p-3">
            <div className="mb-1 h-3 w-3/4 rounded bg-gray-200" />
            <div className="h-2 w-full rounded bg-gray-100" />
          </div>
        ))}
        {!loading && notifs.length === 0 && (
          <div className="py-12 text-center text-xs text-gray-400">Aucune notification pour le moment</div>
        )}
        {notifs.map(n => (
          <Link
            key={n.id} href={n.link_url || "#"}
            className={`flex gap-3 rounded-lg border border-earth/5 p-3 transition-colors hover:bg-earth/5 ${!n.is_read ? "border-gold/20 bg-gold/5" : ""}`}
          >
            <div className="text-lg">{icon(n.type)}</div>
            <div className="min-w-0 flex-1">
              <div className="text-[12px] font-medium text-earth">{n.title}</div>
              {n.body && <div className="mt-0.5 text-[10px] text-gray-500">{n.body}</div>}
              <div className="mt-1 text-[9px] text-gray-300">{new Date(n.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</div>
            </div>
          </Link>
        ))}
      </div>
    </AppShell>
  );
}

export default function Page() {
  return <RequireAuth><NotificationsPage /></RequireAuth>;
}
