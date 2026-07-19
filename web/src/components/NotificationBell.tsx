"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { useSocket } from "@/contexts/SocketContext";

type Notification = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link_url: string | null;
  is_read: boolean;
  created_at: string;
};

export function NotificationBell() {
  const { isAuthenticated, token } = useAuth();
  const { notificationTick } = useSocket();
  const [open, setOpen] = useState(false);
  const [notifs, setNotifs] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  const fetchNotifs = () => {
    if (!isAuthenticated || !token) return;
    const api = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
    fetch(`${api}/notifications`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(d => { setNotifs(d.notifications); setUnread(d.unreadCount); })
      .catch(() => {});
  };

  useEffect(() => { fetchNotifs(); }, [isAuthenticated, token, notificationTick]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  if (!isAuthenticated) return null;

  const markRead = async (id: string) => {
    const api = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
    await fetch(`${api}/notifications/${id}/read`, { method: "PUT", headers: { Authorization: `Bearer ${token}` } });
    setNotifs(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    setUnread(prev => Math.max(0, prev - 1));
  };

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} className="relative text-white hover:text-gold transition-colors text-sm">
        🔔
        {unread > 0 && (
          <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-80 rounded-lg border border-earth/20 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-2.5">
            <span className="text-xs font-semibold text-earth">Notifications</span>
            <Link href="/notifications" className="text-[10px] text-gold hover:underline" onClick={() => setOpen(false)}>
              Voir tout
            </Link>
          </div>
          {notifs.length === 0 && (
            <div className="px-4 py-6 text-center text-[11px] text-gray-400">Aucune notification</div>
          )}
          {notifs.slice(0, 5).map(n => (
            <Link
              key={n.id} href={n.link_url || "#"}
              onClick={() => { markRead(n.id); setOpen(false); }}
              className={`flex gap-3 border-b border-gray-50 px-4 py-2.5 transition-colors hover:bg-earth/5 ${!n.is_read ? "bg-gold/5" : ""}`}
            >
              <div className="shrink-0 text-sm">{n.type === "property_approved" ? "✅" : n.type === "new_message" ? "💬" : n.type === "visit_request" ? "📅" : n.type === "visit_accepted" ? "✅" : n.type === "visit_cancelled" ? "❌" : n.type === "verification_approved" ? "✅" : "🔔"}</div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[11px] font-medium text-earth">{n.title}</div>
                {n.body && <div className="mt-0.5 line-clamp-2 text-[10px] text-gray-500">{n.body}</div>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
