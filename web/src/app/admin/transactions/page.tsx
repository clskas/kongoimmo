"use client";
import { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { Badge } from "@/components/Badge";
import { SkeletonTable } from "@/components/Skeleton";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/i18n/context";
import { cancelAdminEscrow, getAdminEscrow, type AdminEscrow } from "@/lib/api";

const STATUSES = ["", "initiated", "accepted", "paid", "keys_confirmed", "released", "cancelled"] as const;
const LABELS: Record<string, string> = {
  initiated: "Initiée", accepted: "Acceptée", paid: "Payée (bloquée)",
  keys_confirmed: "Clés remises", released: "Libérée", cancelled: "Annulée",
};
const VARIANTS: Record<string, "success" | "warning" | "danger" | "info" | "neutral"> = {
  initiated: "neutral", accepted: "info", paid: "warning",
  keys_confirmed: "info", released: "success", cancelled: "danger",
};

export default function AdminTransactionsPage() {
  const { t } = useI18n();
  const { token, user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [rows, setRows] = useState<AdminEscrow[]>([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!token) return;
    setLoading(true);
    try { setRows(await getAdminEscrow(token, status || undefined)); } catch (e) {
      toast(e instanceof Error ? e.message : "Erreur", "error");
    }
    setLoading(false);
  };

  useEffect(() => { load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, status]);

  const cancel = async (id: string) => {
    if (!token) return;
    const reason = prompt("Motif de l'annulation (litige, fraude…) :");
    if (reason === null) return;
    try { await cancelAdminEscrow(token, id, reason); toast("Transaction annulée"); await load(); } catch (e) {
      toast(e instanceof Error ? e.message : "Erreur", "error");
    }
  };

  if (!isAuthenticated || user?.role !== "admin") {
    return <AdminShell title={t.admin.accessDenied}><p className="text-sm text-red-500">{t.admin.accessReservedShort}</p></AdminShell>;
  }

  const blocked = rows.filter((r) => r.status === "paid" || r.status === "keys_confirmed")
    .reduce((sum, r) => sum + Number(r.amount_usd || 0), 0);

  return (
    <AdminShell title={t.admin.transactions}>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <select value={status} onChange={(e) => setStatus(e.target.value)}
          className="rounded-lg border border-sand px-3 py-2 text-xs outline-none focus:border-gold">
          {STATUSES.map((s) => <option key={s} value={s}>{s ? LABELS[s] : "Tous les statuts"}</option>)}
        </select>
        <span className="text-xs text-gray-500">Fonds actuellement bloqués (séquestre) : <b>{blocked.toFixed(2)} USD</b></span>
      </div>
      {loading ? <SkeletonTable rows={6} cols={7} /> : (
        <div className="rounded-lg border bg-white shadow-sm overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cream text-[10px] text-gray-600">
              <tr>
                <th className="px-3 py-2 font-semibold">Date</th>
                <th className="px-3 py-2 font-semibold">Bien</th>
                <th className="px-3 py-2 font-semibold">Payeur</th>
                <th className="px-3 py-2 font-semibold">Bénéficiaire</th>
                <th className="px-3 py-2 font-semibold">Montant</th>
                <th className="px-3 py-2 font-semibold">Statut</th>
                <th className="px-3 py-2 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-sand/50 hover:bg-gray-50">
                  <td className="px-3 py-2 text-gray-500">{new Date(r.created_at).toLocaleDateString("fr-FR")}</td>
                  <td className="px-3 py-2 font-medium">{r.property_title}</td>
                  <td className="px-3 py-2">{r.payer_name || r.payer_phone}</td>
                  <td className="px-3 py-2">{r.payee_name || r.payee_phone}</td>
                  <td className="px-3 py-2">{Number(r.amount_usd).toFixed(2)} $</td>
                  <td className="px-3 py-2"><Badge variant={VARIANTS[r.status] ?? "neutral"}>{LABELS[r.status] ?? r.status}</Badge></td>
                  <td className="px-3 py-2">
                    {r.status !== "released" && r.status !== "cancelled" && (
                      <button onClick={() => cancel(r.id)}
                        className="rounded bg-red-50 px-2 py-1 text-[9px] text-red-600 hover:bg-red-600 hover:text-white transition-colors">
                        Annuler
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={7} className="px-3 py-6 text-center text-gray-400">Aucune transaction</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
}
