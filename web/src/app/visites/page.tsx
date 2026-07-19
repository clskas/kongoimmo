"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { RequireAuth } from "@/components/RequireAuth";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/i18n/context";
import { getMyVisitBookings, updateVisitBookingStatus } from "@/lib/api";
import type { VisitBooking } from "@/lib/types";

export default function VisitesPage() {
  const { token } = useAuth();
  const { t } = useI18n();
  const [bookings, setBookings] = useState<VisitBooking[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!token) return;
    try { setBookings(await getMyVisitBookings(token)); } catch {}
    setLoading(false);
  }, [token]);

  useEffect(() => { load(); }, [load]);

  const handleStatus = async (id: string, status: string) => {
    if (!token || !confirm("Confirmer ?")) return;
    try { await updateVisitBookingStatus(token, id, status); await load(); } catch { alert("Erreur"); }
  };

  const badgeVariant = (s: string) =>
    s === "accepted" ? "success" as const : s === "completed" ? "info" as const : s === "cancelled" ? "danger" as const : "warning" as const;

  return (
    <RequireAuth>
    <AppShell title={t.visit.myVisits}>
      <Link href="/visites/calendrier" className="inline-block mb-2 rounded-lg bg-gold/10 px-3 py-1.5 text-[10px] text-gold hover:bg-gold hover:text-white transition-colors">
        📅 Vue calendrier
      </Link>
      {loading ? <p className="text-xs text-gray-400">{t.common.loading}</p> : (
        <div className="space-y-2">
          {bookings.map((b) => (
            <div key={b.id} className="rounded-card border border-sand p-3">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-xs font-semibold">{b.emoji} {b.property_title}</div>
                  <div className="text-[9px] text-gray-500">{new Date(b.date).toLocaleDateString()} · {b.start_time?.slice(0, 5)} - {b.end_time?.slice(0, 5)}</div>
                </div>
                <Badge variant={badgeVariant(b.status)}>{t.visit[b.status as keyof typeof t.visit] || b.status}</Badge>
              </div>
              {b.status === "pending" && (
                <div className="flex gap-1 mt-2">
                  <Button onClick={() => handleStatus(b.id, "cancelled")}>{t.common.cancel}</Button>
                </div>
              )}
            </div>
          ))}
          {bookings.length === 0 && <p className="text-xs text-gray-500">{t.visit.noVisits}</p>}
        </div>
      )}
    </AppShell>
    </RequireAuth>
  );
}
