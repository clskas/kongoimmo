"use client";
import { useState, useEffect, useCallback } from "react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/Button";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/i18n/context";
import { getReceipts, createReceipt, updateReceipt, deleteReceipt } from "@/lib/api";
import { formatUsd } from "@/lib/format";
import type { Receipt } from "@/lib/types";

export default function ReceiptsPage() {
  const { token, isAuthenticated } = useAuth();
  const { t } = useI18n();
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ contractId: "", month: "", amountUsd: "", paymentMethod: "mobile_money" });

  const load = useCallback(async () => {
    if (!token) return;
    try { setReceipts(await getReceipts(token)); } catch {}
    setLoading(false);
  }, [token]);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async () => {
    if (!token || !form.contractId || !form.month || !form.amountUsd) return;
    try { await createReceipt(token, { ...form, amountUsd: Number(form.amountUsd) }); setShowForm(false); setForm({ contractId: "", month: "", amountUsd: "", paymentMethod: "mobile_money" }); await load(); } catch { alert("Erreur"); }
  };

  const handleEdit = async (id: string) => {
    if (!token || !form.contractId || !form.month || !form.amountUsd) return;
    try { await updateReceipt(token, id, { ...form, amountUsd: Number(form.amountUsd) }); setEditingId(null); setShowForm(false); setForm({ contractId: "", month: "", amountUsd: "", paymentMethod: "mobile_money" }); await load(); } catch { alert("Erreur"); }
  };

  const handleDelete = async (id: string) => {
    if (!token || !confirm("Supprimer cette quittance ?")) return;
    try { await deleteReceipt(token, id); await load(); } catch { alert("Erreur"); }
  };

  const startEdit = (r: Receipt) => {
    setEditingId(r.id);
    setShowForm(true);
    setForm({ contractId: r.contract_id, month: r.month, amountUsd: String(r.amount_usd), paymentMethod: r.payment_method });
  };

  if (!isAuthenticated) {
    return <AppShell title={t.receipt.title}><p className="text-xs text-gray-500">Connectez-vous.</p></AppShell>;
  }

  return (
    <AppShell title={t.receipt.title}>
      <div className="mb-3"><Button onClick={() => setShowForm(!showForm)}>+ Nouvelle quittance</Button></div>

      {showForm && (
        <div className="rounded-card border border-gold bg-cream p-3 mb-3 space-y-2">
          <input value={form.contractId} onChange={(e) => setForm({ ...form, contractId: e.target.value })} placeholder="ID du contrat *"
            className="w-full rounded-card border border-sand px-3 py-2 text-xs outline-none" />
          <input type="month" value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })}
            className="w-full rounded-card border border-sand px-3 py-2 text-xs outline-none" />
          <input type="number" value={form.amountUsd} onChange={(e) => setForm({ ...form, amountUsd: e.target.value })} placeholder="Montant USD *"
            className="w-full rounded-card border border-sand px-3 py-2 text-xs outline-none" />
          <div className="flex gap-2">
            {editingId ? (
              <Button onClick={() => handleEdit(editingId)}>Modifier</Button>
            ) : (
              <Button onClick={handleCreate}>{t.common.save}</Button>
            )}
            <Button variant="secondary" onClick={() => { setShowForm(false); setEditingId(null); setForm({ contractId: "", month: "", amountUsd: "", paymentMethod: "mobile_money" }); }}>{t.common.cancel}</Button>
          </div>
        </div>
      )}

      {loading ? <p className="text-xs text-gray-400">{t.common.loading}</p> : (
        <div className="space-y-2">
          {receipts.map((r) => (
            <div key={r.id} className="rounded-card border border-sand p-3">
              <div className="flex justify-between items-start">
                <div>
                  <div className="text-xs font-semibold">{r.emoji} {r.property_title}</div>
                  <div className="text-[9px] text-gray-500">{new Date(r.month + "-01").toLocaleDateString("fr", { month: "long", year: "numeric" })}</div>
                  <div className="text-[9px] text-gray-500">{t.receipt.amount}: {formatUsd(Number(r.amount_usd))}</div>
                </div>
                <div className="text-right">
                  <div className="text-[9px] text-gray-400">{new Date(r.payment_date).toLocaleDateString()}</div>
                  <div className="text-[9px] text-gray-400">{r.payment_method}</div>
                </div>
              </div>
              <div className="mt-2 flex gap-2">
                <Button variant="secondary">{t.receipt.download}</Button>
                <button onClick={() => startEdit(r)} className="text-[10px] text-gold underline">Modifier</button>
                <button onClick={() => handleDelete(r.id)} className="text-[10px] text-red-500 underline">Supprimer</button>
              </div>
            </div>
          ))}
          {receipts.length === 0 && <p className="text-xs text-gray-500">Aucune quittance.</p>}
        </div>
      )}
    </AppShell>
  );
}
