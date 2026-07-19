"use client";
import { useEffect, useMemo, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { Badge } from "@/components/Badge";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/i18n/context";
import { getAdminProperties, updateAdminProperty, deleteAdminProperty } from "@/lib/api";
import type { AdminProperty } from "@/lib/types";

const PAGE_SIZE = 10;
const STATUS_OPTS = ["all", "pending", "active", "archived"] as const;
const BADGE_STATUS: Record<string, "success" | "danger" | "warning"> = {
  active: "success", archived: "danger", pending: "warning",
};
const BADGE_VERIF: Record<string, "success" | "info" | "neutral" | "warning"> = {
  certified: "success", identity_verified: "info", unverified: "neutral", pending: "warning",
};

export default function AdminPropertiesPage() {
  const { t } = useI18n();
  const { token, user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [props, setProps] = useState<AdminProperty[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(0);

  const load = async () => {
    if (!token) return;
    try { setProps(await getAdminProperties(token)); } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const approve = async (id: string) => {
    if (!token) return;
    try { await updateAdminProperty(token, id, { status: "active" }); await load(); toast("Bien approuvé"); } catch { toast("Erreur", "error"); }
  };

  const toggleStatus = async (id: string, current: string) => {
    if (!token) return;
    const next = current === "active" ? "archived" : current === "pending" ? "active" : "active";
    try { await updateAdminProperty(token, id, { status: next }); await load(); toast("Statut mis à jour"); } catch { toast("Erreur", "error"); }
  };

  const toggleBadge = async (id: string, current: string) => {
    if (!token) return;
    const next = current === "certified" ? "unverified" : "certified";
    try { await updateAdminProperty(token, id, { verificationBadge: next }); await load(); toast("Badge mis à jour"); } catch { toast("Erreur", "error"); }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!token || !confirm(`Supprimer le bien "${title}" ?`)) return;
    try { await deleteAdminProperty(token, id); await load(); toast("Bien supprimé"); } catch { toast("Erreur", "error"); }
  };

  const filtered = useMemo(() => {
    let f = props;
    if (search) {
      const q = search.toLowerCase();
      f = f.filter((p) =>
        p.title.toLowerCase().includes(q) ||
        p.commune.toLowerCase().includes(q) ||
        (p.owner_name || "").toLowerCase().includes(q)
      );
    }
    if (statusFilter !== "all") f = f.filter((p) => p.status === statusFilter);
    return f;
  }, [props, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageSafe = Math.min(page, totalPages - 1);
  const pageData = filtered.slice(pageSafe * PAGE_SIZE, (pageSafe + 1) * PAGE_SIZE);

  useEffect(() => { setPage(0); }, [search, statusFilter]);

  if (!isAuthenticated || user?.role !== "admin") {
    return <AdminShell title={t.admin.accessDenied}><p className="text-sm text-red-500">{t.admin.accessReservedShort}</p></AdminShell>;
  }

  return (
    <AdminShell title={t.admin.propertiesPage.title}>
      <div className="flex items-center gap-3 mb-4">
        <input value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder={t.admin.propertiesPage.searchPlaceholder}
          className="flex-1 rounded-lg border border-sand px-3 py-2 text-xs outline-none focus:border-gold" />
        <div className="flex gap-1">
          {STATUS_OPTS.map((s) => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={`rounded-lg px-3 py-1.5 text-[11px] font-medium transition-colors ${
                statusFilter === s ? "bg-gold text-white shadow" : "border border-sand bg-white text-gray-600 hover:border-gold"
              }`}>
              {s === "all" ? t.admin.status.all : (t.admin.status as Record<string, string>)[s] || s}
            </button>
          ))}
        </div>
      </div>
      {loading ? (
        <div className="space-y-2 animate-pulse">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-10 bg-gray-100 rounded" />
          ))}
        </div>
      ) : (
        <div className="rounded-lg border bg-white shadow-sm overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cream text-[10px] text-gray-600">
              <tr>
                <th className="px-3 py-2 font-semibold">{t.admin.propertiesPage.columns.title}</th>
                <th className="px-3 py-2 font-semibold">{t.admin.propertiesPage.columns.commune}</th>
                <th className="px-3 py-2 font-semibold">{t.admin.propertiesPage.columns.type}</th>
                <th className="px-3 py-2 font-semibold">{t.admin.propertiesPage.columns.price}</th>
                <th className="px-3 py-2 font-semibold">{t.admin.propertiesPage.columns.owner}</th>
                <th className="px-3 py-2 font-semibold">{t.admin.propertiesPage.columns.status}</th>
                <th className="px-3 py-2 font-semibold">{t.admin.propertiesPage.columns.badge}</th>
                <th className="px-3 py-2 font-semibold">{t.admin.propertiesPage.columns.actions}</th>
              </tr>
            </thead>
            <tbody>
              {pageData.map((p) => (
                <tr key={p.id} className={`border-t border-sand/50 hover:bg-gray-50 ${p.status === "pending" ? "bg-gold/5" : ""}`}>
                  <td className="px-3 py-2 font-medium max-w-[160px] truncate">{p.title}</td>
                  <td className="px-3 py-2 text-gray-500">{p.commune}</td>
                  <td className="px-3 py-2 text-gray-500">{p.property_type} · {p.listing_type}</td>
                  <td className="px-3 py-2 font-semibold">{parseFloat(p.price_usd).toLocaleString("fr-FR")}$</td>
                  <td className="px-3 py-2 text-gray-500">{p.owner_name}</td>
                  <td className="px-3 py-2"><Badge variant={BADGE_STATUS[p.status]}>{(t.admin.status as Record<string, string>)[p.status] || p.status}</Badge></td>
                  <td className="px-3 py-2"><Badge variant={BADGE_VERIF[p.verification_badge]} className="text-[8px]">{(t.admin.status as Record<string, string>)[p.verification_badge] || p.verification_badge}</Badge></td>
                  <td className="px-3 py-2">
                    <div className="flex gap-1">
                      {p.status === "pending" ? (
                        <button onClick={() => approve(p.id)}
                          className="rounded bg-forest px-2 py-1 text-[9px] text-white hover:opacity-90 transition-colors">
                          {t.admin.actions.approve}
                        </button>
                      ) : (
                        <button onClick={() => toggleStatus(p.id, p.status)}
                          className="rounded bg-cream px-2 py-1 text-[9px] text-gold hover:bg-gold hover:text-white transition-colors">
                          {p.status === "active" ? t.admin.actions.archive : t.admin.actions.activate}
                        </button>
                      )}
                      <button onClick={() => toggleBadge(p.id, p.verification_badge)}
                        className="rounded bg-cream px-2 py-1 text-[9px] text-info hover:bg-info hover:text-white transition-colors">
                        {p.verification_badge === "certified" ? t.admin.actions.decertify : t.admin.actions.certify}
                      </button>
                      <button onClick={() => handleDelete(p.id, p.title)}
                        className="rounded bg-red-50 px-2 py-1 text-[9px] text-red-600 hover:bg-red-600 hover:text-white transition-colors">
                        {t.admin.actions.delete}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={8} className="px-3 py-6 text-center text-gray-400">{t.admin.propertiesPage.noResults}</td></tr>
              )}
            </tbody>
          </table>
          <div className="flex items-center justify-between border-t border-sand/50 px-3 py-2 text-[10px] text-gray-400">
            <span>{filtered.length} {t.admin.propertiesPage.count}</span>
            {totalPages > 1 && (
              <div className="flex gap-1">
                <button disabled={pageSafe === 0} onClick={() => setPage(p => p - 1)}
                  className="rounded px-2 py-0.5 hover:bg-cream disabled:opacity-30">←</button>
                <span className="px-1">{pageSafe + 1}/{totalPages}</span>
                <button disabled={pageSafe >= totalPages - 1} onClick={() => setPage(p => p + 1)}
                  className="rounded px-2 py-0.5 hover:bg-cream disabled:opacity-30">→</button>
              </div>
            )}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
