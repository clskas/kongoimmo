"use client";
import { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { SkeletonTable } from "@/components/Skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/i18n/context";
import { getAdminAuditLog, type AdminAuditEntry } from "@/lib/api";

const ACTION_LABELS: Record<string, string> = {
  "user.update": "Utilisateur modifié",
  "user.delete": "Utilisateur supprimé",
  "user.suspend": "Utilisateur suspendu",
  "user.unsuspend": "Utilisateur réactivé",
  "verification.approved": "Vérification approuvée",
  "verification.rejected": "Vérification rejetée",
  "property.update": "Bien modifié",
  "property.delete": "Bien supprimé",
  "escrow.cancel": "Transaction annulée",
  "review.delete": "Avis supprimé",
};

export default function AdminAuditLogPage() {
  const { t } = useI18n();
  const { token, user, isAuthenticated } = useAuth();
  const [rows, setRows] = useState<AdminAuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    getAdminAuditLog(token)
      .then(setRows)
      .catch((e) => setError(e instanceof Error ? e.message : "Erreur"))
      .finally(() => setLoading(false));
  }, [token]);

  if (!isAuthenticated || user?.role !== "admin") {
    return <AdminShell title={t.admin.accessDenied}><p className="text-sm text-red-500">{t.admin.accessReservedShort}</p></AdminShell>;
  }

  return (
    <AdminShell title={t.admin.auditLog}>
      {error && <p className="mb-3 text-xs text-red-500">{error}</p>}
      {loading ? <SkeletonTable rows={8} cols={4} /> : (
        <div className="rounded-lg border bg-white shadow-sm overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cream text-[10px] text-gray-600">
              <tr>
                <th className="px-3 py-2 font-semibold">Date</th>
                <th className="px-3 py-2 font-semibold">Administrateur</th>
                <th className="px-3 py-2 font-semibold">Action</th>
                <th className="px-3 py-2 font-semibold">Détails</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-sand/50 hover:bg-gray-50 align-top">
                  <td className="px-3 py-2 text-gray-500 whitespace-nowrap">{new Date(r.created_at).toLocaleString("fr-FR")}</td>
                  <td className="px-3 py-2">{r.admin_name || r.admin_phone || "—"}</td>
                  <td className="px-3 py-2 font-medium">
                    {ACTION_LABELS[r.action] ?? r.action}
                    <div className="text-[10px] text-gray-400">{r.target_type} {r.target_id?.slice(0, 8)}</div>
                  </td>
                  <td className="px-3 py-2 font-mono text-[10px] text-gray-500 max-w-md break-all">
                    {r.details ? JSON.stringify(r.details) : ""}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={4} className="px-3 py-6 text-center text-gray-400">Aucune action enregistrée</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
}
