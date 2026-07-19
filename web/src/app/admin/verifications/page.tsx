"use client";
import { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { Badge } from "@/components/Badge";
import { SkeletonCard } from "@/components/Skeleton";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/i18n/context";
import { getAdminVerifications, updateAdminVerification } from "@/lib/api";
import type { AdminVerification } from "@/lib/types";

const STATUS_OPTS = ["", "pending", "approved", "rejected"] as const;
const BADGE_MAP: Record<string, "success" | "warning" | "danger" | "neutral"> = {
  approved: "success", pending: "warning", rejected: "danger",
};

function isPreviewable(url: string) {
  return url.startsWith("http") && (url.match(/\.(jpg|jpeg|png|gif|webp)(\?|$)/i) || url.startsWith("https://res.cloudinary.com"));
}

export default function AdminVerificationsPage() {
  const { t } = useI18n();
  const { token, user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [verifs, setVerifs] = useState<AdminVerification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("pending");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const load = async () => {
    if (!token) return;
    try { setVerifs(await getAdminVerifications(token, filter || undefined)); } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, filter]);

  const handle = async (id: string, status: string) => {
    if (!token) return;
    try { await updateAdminVerification(token, id, { status }); await load(); toast(`Vérification ${status === "approved" ? "approuvée" : "rejetée"}`); } catch { toast("Erreur", "error"); }
  };

  if (!isAuthenticated || user?.role !== "admin") {
    return <AdminShell title={t.admin.accessDenied}><p className="text-sm text-red-500">{t.admin.accessReservedShort}</p></AdminShell>;
  }

  return (
    <AdminShell title={t.admin.verificationsPage.title}>
      <div className="flex gap-2 mb-4">
        {STATUS_OPTS.map((s) => (
          <button key={s} onClick={() => setFilter(s)}
            className={`rounded-lg px-3 py-1.5 text-[11px] font-medium transition-colors ${
              filter === s ? "bg-gold text-white shadow" : "border border-sand bg-white text-gray-600 hover:border-gold"
            }`}>
            {s || t.admin.status.all}
          </button>
        ))}
      </div>
      {loading ? (
        <SkeletonCard count={4} />
      ) : (
        <div className="space-y-3">
          {verifs.map((v) => (
            <div key={v.id} className="rounded-lg border bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-cream px-2 py-0.5 text-[10px] font-semibold text-gold">{v.type}</span>
                    <Badge variant={BADGE_MAP[v.status] || "neutral"}>{(t.admin.status as Record<string, string>)[v.status] || v.status}</Badge>
                  </div>
                  <div className="text-xs text-gray-700">{v.user_name || t.admin.verificationsPage.unknownUser}</div>
                  <div className="text-[10px] text-gray-400">{t.admin.verificationsPage.createdAt} {new Date(v.created_at).toLocaleDateString("fr-FR")}</div>
                  {v.notes && <div className="text-[10px] text-gray-500 italic">{t.admin.verificationsPage.note} {v.notes}</div>}
                  {v.document_url && isPreviewable(v.document_url) && (
                    <button onClick={() => setPreviewUrl(v.document_url!)}
                      className="text-[10px] text-gold hover:underline mt-1">
                      Voir le document
                    </button>
                  )}
                </div>
              </div>
              {v.status === "pending" && (
                <div className="flex gap-2 mt-3">
                  <button onClick={() => handle(v.id, "approved")}
                    className="rounded-lg bg-forest px-3 py-1.5 text-[11px] font-medium text-white hover:opacity-90">
                    ✓ {t.admin.actions.approve}
                  </button>
                  <button onClick={() => handle(v.id, "rejected")}
                    className="rounded-lg border border-alert px-3 py-1.5 text-[11px] font-medium text-alert hover:bg-alert hover:text-white transition-colors">
                    ✕ {t.admin.actions.reject}
                  </button>
                </div>
              )}
            </div>
          ))}
          {verifs.length === 0 && <p className="text-center text-xs text-gray-400 py-8">{t.admin.verificationsPage.noResults}</p>}
        </div>
      )}
      {previewUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={() => setPreviewUrl(null)}>
          <div className="relative max-w-2xl max-h-[90vh] p-2" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setPreviewUrl(null)}
              className="absolute -top-2 -right-2 z-10 rounded-full bg-white w-6 h-6 flex items-center justify-center text-xs font-bold shadow">✕</button>
            <img src={previewUrl} alt="Document" className="rounded-lg max-w-full max-h-[85vh] object-contain" />
          </div>
        </div>
      )}
    </AdminShell>
  );
}
