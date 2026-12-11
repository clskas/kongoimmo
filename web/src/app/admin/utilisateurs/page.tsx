"use client";
import { useEffect, useMemo, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { Badge } from "@/components/Badge";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/i18n/context";
import { getAdminUsers, updateAdminUser, deleteAdminUser, suspendAdminUser, unsuspendAdminUser } from "@/lib/api";
import { roleLabel } from "@/lib/labels";
import type { AdminUser } from "@/lib/types";

const PAGE_SIZE = 10;
const ROLE_CYCLE = ["seeker", "owner", "agency", "admin"] as const;
const ROLE_VARIANTS: Record<string, "neutral" | "success" | "info" | "danger"> = {
  seeker: "neutral", owner: "success", agency: "info", admin: "danger",
};

export default function AdminUsersPage() {
  const { t } = useI18n();
  const { token, user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);

  const load = async () => {
    if (!token) return;
    try { setUsers(await getAdminUsers(token)); } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const toggleRole = async (id: string, currentRole: string) => {
    if (!token) return;
    const nextRole = ROLE_CYCLE[(ROLE_CYCLE.indexOf(currentRole as typeof ROLE_CYCLE[number]) + 1) % ROLE_CYCLE.length];
      try { await updateAdminUser(token, id, { role: nextRole }); await load(); toast("Rôle changé"); } catch (e) { toast(e instanceof Error ? e.message : "Erreur", "error"); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!token || !confirm(`Supprimer l'utilisateur "${name || id}" ?`)) return;
    try { await deleteAdminUser(token, id); await load(); toast("Utilisateur supprimé"); } catch { toast("Erreur", "error"); }
  };

  const toggleSuspend = async (id: string, suspended: boolean) => {
    if (!token) return;
    try {
      if (suspended) {
        await unsuspendAdminUser(token, id);
        toast("Compte réactivé");
      } else {
        const reason = prompt("Motif de la suspension (visible dans le journal d'audit) :");
        if (reason === null) return;
        await suspendAdminUser(token, id, reason);
        toast("Compte suspendu");
      }
      await load();
    } catch (e) { toast(e instanceof Error ? e.message : "Erreur", "error"); }
  };

  const filtered = useMemo(() => {
    if (!search) return users;
    const q = search.toLowerCase();
    return users.filter((u) =>
      (u.full_name || "").toLowerCase().includes(q) || (u.phone || "").includes(q) || (u.email || "").toLowerCase().includes(q)
    );
  }, [users, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageSafe = Math.min(page, totalPages - 1);
  const pageData = filtered.slice(pageSafe * PAGE_SIZE, (pageSafe + 1) * PAGE_SIZE);

  useEffect(() => { setPage(0); }, [search]);

  if (!isAuthenticated || user?.role !== "admin") {
    return <AdminShell title={t.admin.accessDenied}><p className="text-sm text-red-500">{t.admin.accessReservedShort}</p></AdminShell>;
  }

  return (
    <AdminShell title={t.admin.usersPage.title}>
      <div className="mb-4">
        <input value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder={t.admin.usersPage.searchPlaceholder}
          className="w-full rounded-lg border border-sand px-3 py-2 text-xs outline-none focus:border-gold" />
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
                <th className="px-3 py-2 font-semibold">{t.admin.usersPage.columns.name}</th>
                <th className="px-3 py-2 font-semibold">{t.admin.usersPage.columns.phone}</th>
                <th className="px-3 py-2 font-semibold">{t.admin.usersPage.columns.role}</th>
                <th className="px-3 py-2 font-semibold">{t.admin.usersPage.columns.trust}</th>
                <th className="px-3 py-2 font-semibold">{t.admin.usersPage.columns.rating}</th>
                <th className="px-3 py-2 font-semibold">{t.admin.usersPage.columns.reviews}</th>
                <th className="px-3 py-2 font-semibold">{t.admin.usersPage.columns.actions}</th>
              </tr>
            </thead>
            <tbody>
              {pageData.map((u) => (
                <tr key={u.id} className="border-t border-sand/50 hover:bg-gray-50">
                  <td className="px-3 py-2 font-medium">
                    {u.full_name || "—"}
                    {u.suspended_at && <span className="ml-1"><Badge variant="danger">Suspendu</Badge></span>}
                  </td>
                  <td className="px-3 py-2 text-gray-500">
                    <div>{u.phone || "—"}</div>
                    {u.email && <div className="text-[10px] text-gray-400">{u.email}</div>}
                  </td>
                  <td className="px-3 py-2"><Badge variant={ROLE_VARIANTS[u.role]}>{roleLabel(u.role)}</Badge></td>
                  <td className="px-3 py-2">{u.trust_level}/3</td>
                  <td className="px-3 py-2">{u.rating}⭐</td>
                  <td className="px-3 py-2 text-gray-500">{u.review_count}</td>
                  <td className="px-3 py-2">
                    <button onClick={() => toggleRole(u.id, u.role)}
                      className="rounded bg-cream px-2 py-1 text-[9px] text-gold hover:bg-gold hover:text-white transition-colors">
                      {t.admin.actions.changeRole}
                    </button>
                    <button onClick={() => toggleSuspend(u.id, !!u.suspended_at)}
                      className="rounded bg-amber-50 px-2 py-1 text-[9px] text-amber-700 hover:bg-amber-600 hover:text-white transition-colors ml-1">
                      {u.suspended_at ? "Réactiver" : "Suspendre"}
                    </button>
                    <button onClick={() => handleDelete(u.id, u.full_name || "")}
                      className="rounded bg-red-50 px-2 py-1 text-[9px] text-red-600 hover:bg-red-600 hover:text-white transition-colors ml-1">
                      {t.admin.actions.delete}
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={7} className="px-3 py-6 text-center text-gray-400">{t.admin.usersPage.noResults}</td></tr>
              )}
            </tbody>
          </table>
          <div className="flex items-center justify-between border-t border-sand/50 px-3 py-2 text-[10px] text-gray-400">
            <span>{filtered.length} {t.admin.usersPage.count}</span>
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
