"use client";
import { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { Badge } from "@/components/Badge";
import { useToast } from "@/components/Toast";
import { SkeletonCard } from "@/components/Skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/i18n/context";
import { getReports, updateReportStatus } from "@/lib/api";
import type { Report } from "@/lib/types";

const STATUS_OPTS = ["", "open", "investigating", "resolved", "dismissed"] as const;
const BADGE_MAP: Record<string, "danger" | "warning" | "success" | "neutral"> = {
  open: "danger", investigating: "warning", resolved: "success", dismissed: "neutral",
};

export default function AdminReportsPage() {
  const { t } = useI18n();
  const { token, user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");

  const load = async () => {
    if (!token) return;
    try { setReports(await getReports(token, statusFilter || undefined)); } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, statusFilter]);

  const handleStatus = async (id: string, status: string) => {
    if (!token) return;
    try { await updateReportStatus(token, id, status); await load(); toast("Statut mis à jour"); } catch { toast("Erreur", "error"); }
  };

  if (!isAuthenticated || user?.role !== "admin") {
    return <AdminShell title={t.admin.accessDenied}><p className="text-sm text-red-500">{t.admin.accessReservedShort}</p></AdminShell>;
  }

  return (
    <AdminShell title={t.admin.reportsPage.title}>
      <div className="flex gap-2 mb-4">
        {STATUS_OPTS.map((s) => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={`rounded-lg px-3 py-1.5 text-[11px] font-medium transition-colors ${
              statusFilter === s ? "bg-gold text-white shadow" : "border border-sand bg-white text-gray-600 hover:border-gold"
            }`}>
            {s ? t.admin.status[s] : t.admin.status.all}
          </button>
        ))}
      </div>
      {loading ? (
        <SkeletonCard count={4} />
      ) : (
        <div className="space-y-3">
          {reports.map((r) => (
            <div key={r.id} className="rounded-lg border bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between">
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-gray-800">{r.reason}</span>
                    <Badge variant={BADGE_MAP[r.status]}>{(t.admin.status as Record<string, string>)[r.status] || r.status}</Badge>
                  </div>
                  <div className="text-xs text-gray-500">{r.description || t.admin.reportsPage.noDescription}</div>
                  <div className="flex gap-4 text-[10px] text-gray-400">
                    <span>{t.admin.reportsPage.reportedBy} {r.reporter_id?.slice(0, 8)}</span>
                    <span>{t.admin.reportsPage.on} {new Date(r.created_at).toLocaleDateString("fr-FR")}</span>
                  </div>
                </div>
              </div>
              {(r.status === "open" || r.status === "investigating") && (
                <div className="flex gap-2 mt-3">
                  {r.status === "open" && (
                    <button onClick={() => handleStatus(r.id, "investigating")}
                      className="rounded-lg bg-gold px-3 py-1.5 text-[11px] font-medium text-white hover:opacity-90">
                      {t.admin.actions.investigate}
                    </button>
                  )}
                  <button onClick={() => handleStatus(r.id, "resolved")}
                    className="rounded-lg bg-forest px-3 py-1.5 text-[11px] font-medium text-white hover:opacity-90">
                    {t.admin.actions.resolve}
                  </button>
                  <button onClick={() => handleStatus(r.id, "dismissed")}
                    className="rounded-lg border border-gray-300 px-3 py-1.5 text-[11px] font-medium text-gray-600 hover:bg-gray-100 transition-colors">
                    {t.admin.actions.reject}
                  </button>
                </div>
              )}
            </div>
          ))}
          {reports.length === 0 && <p className="text-center text-xs text-gray-400 py-8">{t.admin.reportsPage.noResults}</p>}
        </div>
      )}
    </AdminShell>
  );
}
