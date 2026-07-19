"use client";
import { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { Badge } from "@/components/Badge";
import { useAuth } from "@/contexts/AuthContext";
import { SkeletonTable } from "@/components/Skeleton";
import { useI18n } from "@/i18n/context";
import { getAdminContracts } from "@/lib/api";
import { statusLabel } from "@/lib/labels";
import type { AdminContract } from "@/lib/types";

const STATUS_VARIANTS: Record<string, "success" | "warning" | "danger" | "info"> = {
  active: "success",
  terminated: "danger",
  expired: "info",
};
const PAYMENT_VARIANTS: Record<string, "success" | "warning" | "danger"> = {
  paid: "success",
  pending: "warning",
  overdue: "danger",
};

export default function AdminContractsPage() {
  const { t } = useI18n();
  const { token, user, isAuthenticated } = useAuth();
  const [contracts, setContracts] = useState<AdminContract[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!token) return;
    try { setContracts(await getAdminContracts(token)); } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  if (!isAuthenticated || user?.role !== "admin") {
    return <AdminShell title={t.admin.accessDenied}><p className="text-sm text-red-500">{t.admin.accessReservedShort}</p></AdminShell>;
  }

  return (
    <AdminShell title={t.admin.contractsPage.title}>
      {loading ? (
        <SkeletonTable rows={6} cols={8} />
      ) : (
        <div className="rounded-lg border bg-white shadow-sm overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-cream text-[10px] text-gray-600">
              <tr>
                <th className="px-3 py-2 font-semibold">Bien</th>
                <th className="px-3 py-2 font-semibold">Propriétaire</th>
                <th className="px-3 py-2 font-semibold">Locataire</th>
                <th className="px-3 py-2 font-semibold">Loyer</th>
                <th className="px-3 py-2 font-semibold">Statut</th>
                <th className="px-3 py-2 font-semibold">Paiement</th>
                <th className="px-3 py-2 font-semibold">Début</th>
                <th className="px-3 py-2 font-semibold">Fin</th>
              </tr>
            </thead>
            <tbody>
              {contracts.map((c) => (
                <tr key={c.id} className="border-t border-sand/50 hover:bg-gray-50">
                  <td className="px-3 py-2 font-medium">{c.property_title || "—"}</td>
                  <td className="px-3 py-2 text-gray-500">{c.owner_name || "—"}</td>
                  <td className="px-3 py-2 text-gray-500">{c.tenant_name || "—"}</td>
                  <td className="px-3 py-2 font-semibold">{c.monthly_rent_usd.toLocaleString("fr-FR")}$</td>
                  <td className="px-3 py-2"><Badge variant={STATUS_VARIANTS[c.status] || "warning"}>{statusLabel(c.status)}</Badge></td>
                  <td className="px-3 py-2"><Badge variant={PAYMENT_VARIANTS[c.payment_status] || "warning"}>{statusLabel(c.payment_status)}</Badge></td>
                  <td className="px-3 py-2 text-gray-500">{new Date(c.start_date).toLocaleDateString("fr-FR")}</td>
                  <td className="px-3 py-2 text-gray-500">{c.end_date ? new Date(c.end_date).toLocaleDateString("fr-FR") : "—"}</td>
                </tr>
              ))}
              {contracts.length === 0 && (
                <tr><td colSpan={8} className="px-3 py-6 text-center text-gray-400">{t.admin.contractsPage.noResults}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
}
