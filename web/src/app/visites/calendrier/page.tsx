"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/Badge";
import { RequireAuth } from "@/components/RequireAuth";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/i18n/context";
import { getMyVisitSlots, deleteVisitSlot } from "@/lib/api";
import { statusLabel } from "@/lib/labels";

type Booking = { id: string; visitor_name: string; status: string; message?: string };
type Slot = { id: string; date: string; start_time: string; end_time: string; property_title: string; emoji: string; bookings: Booking[] | null };

const DAYS = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];
const BADGE_STATUS: Record<string, "success" | "warning" | "danger" | "info"> = {
  pending: "warning", accepted: "info", completed: "success", cancelled: "danger",
};

export default function VisitCalendarPage() {
  const { token } = useAuth();
  const { t } = useI18n();
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  const [weekOffset, setWeekOffset] = useState(0);

  const load = useCallback(async () => {
    if (!token) return;
    try { setSlots(await getMyVisitSlots(token)); } catch {}
    setLoading(false);
  }, [token]);

  useEffect(() => { load(); }, [load]);

  const handleDeleteSlot = useCallback(async (slotId: string) => {
    if (!token || !confirm("Supprimer ce créneau ?")) return;
    try { await deleteVisitSlot(token, slotId); setSlots(prev => prev.filter(s => s.id !== slotId)); }
    catch { alert("Erreur"); }
  }, [token]);

  const weekStart = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + weekOffset * 7);
    const day = d.getDay();
    d.setDate(d.getDate() - day);
    d.setHours(0, 0, 0, 0);
    return d;
  }, [weekOffset]);

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(weekStart);
      d.setDate(d.getDate() + i);
      return d;
    });
  }, [weekStart]);

  const weekSlots = useMemo(() => {
    const map = new Map<string, Slot[]>();
    for (const s of slots) {
      const key = s.date;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(s);
    }
    return map;
  }, [slots]);

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <RequireAuth>
    <AppShell title="Calendrier des visites" showNav={false}>
      <Link href="/visites" className="text-[10px] text-gold">← Retour</Link>
      <div className="flex items-center justify-between mt-2 mb-3">
        <button onClick={() => setWeekOffset(w => w - 1)} className="text-xs text-gold">← Semaine</button>
        <span className="text-xs font-semibold">
          {weekDays[0].toLocaleDateString("fr-FR")} - {weekDays[6].toLocaleDateString("fr-FR")}
        </span>
        <button onClick={() => setWeekOffset(w => w + 1)} className="text-xs text-gold">Semaine →</button>
      </div>
      {loading ? (
        <p className="text-xs text-gray-400">{t.common.loading}</p>
      ) : (
        <div className="grid grid-cols-7 gap-1">
          {weekDays.map((d, i) => {
            const dateStr = d.toISOString().slice(0, 10);
            const daySlots = weekSlots.get(dateStr) || [];
            const isToday = dateStr === todayStr;
            return (
              <div key={i} className="min-h-[120px] rounded-lg border border-sand/50 bg-white p-1">
                <div className={`text-center text-[9px] font-semibold pb-1 ${isToday ? "text-gold" : "text-gray-500"}`}>
                  {DAYS[d.getDay()]}
                  <br />
                  <span className={`text-[10px] ${isToday ? "text-gold" : ""}`}>{d.getDate()}</span>
                </div>
                <div className="space-y-0.5">
                  {daySlots.map((slot) => (
                    <div key={slot.id} className="group relative rounded bg-cream/50 p-1 text-[8px] leading-tight">
                      <button onClick={() => handleDeleteSlot(slot.id)} className="absolute -top-0.5 -right-0.5 hidden group-hover:flex h-3 w-3 items-center justify-center rounded-full bg-red-500 text-white text-[6px]">✕</button>
                      <div className="font-semibold truncate">{slot.emoji} {slot.property_title}</div>
                      <div className="text-gray-500">{slot.start_time?.slice(0, 5)}-{slot.end_time?.slice(0, 5)}</div>
                      {slot.bookings && slot.bookings.length > 0 && slot.bookings.map((b) => (
                        <div key={b.id} className="flex items-center gap-0.5 mt-0.5">
                          <Badge variant={BADGE_STATUS[b.status] || "warning"} className="!text-[7px] !px-1 !py-0">{statusLabel(b.status)}</Badge>
                          <span className="truncate text-[7px]">{b.visitor_name || "?"}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AppShell>
    </RequireAuth>
  );
}
