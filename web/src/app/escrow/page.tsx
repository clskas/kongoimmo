"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/Button";
import { useAuth } from "@/contexts/AuthContext";
import { createEscrowTransaction, advanceEscrow, getEscrowTransactions } from "@/lib/api";
import { statusLabel } from "@/lib/labels";
import type { EscrowTransaction } from "@/lib/types";

const steps = [
  { title: "Accord des parties", desc: "Termes validés" },
  { title: "Paiement Mobile Money", desc: "M-Pesa · Airtel · Orange" },
  { title: "Séquestre 48h", desc: "KongoImmo conserve les fonds" },
  { title: "Confirmation remise clés", desc: "Locataire confirme" },
  { title: "Libération des fonds", desc: "Propriétaire reçoit (−2.5%)" },
];

export default function EscrowPage() {
  const { token } = useAuth();
  const [transactions, setTransactions] = useState<EscrowTransaction[]>([]);
  const [step, setStep] = useState(0);
  const [currentTxId, setCurrentTxId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) { setLoading(false); return; }
    getEscrowTransactions(token)
      .then((txs) => {
        setTransactions(txs);
        if (txs.length > 0) {
          const active = txs.find((t) => t.current_step < 5) || txs[0];
          setStep(active.current_step - 1);
          setCurrentTxId(active.id);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token]);

  const handleCreate = async () => {
    if (!token) return;
    setSubmitting(true);
    try {
      const tx = await createEscrowTransaction(token, {
        propertyId: "c0000000-0000-4000-8000-000000000001",
        payeeId: "a0000000-0000-4000-8000-000000000001",
        amountUsd: 1200,
      });
      setCurrentTxId(tx.id);
      setStep(0);
      setTransactions((prev) => [...prev, tx]);
    } catch { /* ignore */ }
    setSubmitting(false);
  };

  const handleAdvance = async () => {
    if (!token || !currentTxId) return;
    setSubmitting(true);
    try {
      const tx = await advanceEscrow(token, currentTxId);
      setStep(tx.current_step - 1);
      setTransactions((prev) => prev.map((t) => t.id === tx.id ? { ...t, ...tx } : t));
    } catch { /* ignore */ }
    setSubmitting(false);
  };

  const activeTx = transactions.find((t) => t.id === currentTxId);

  if (!token) {
    return (
      <AppShell subtitle="Paiement sécurisé" title="Escrow">
        <p className="text-sm text-gray-500">Connectez-vous pour utiliser l&apos;escrow.</p>
        <Link href="/login?redirect=/escrow"><Button>Se connecter</Button></Link>
      </AppShell>
    );
  }

  return (
    <AppShell subtitle="Paiement sécurisé" title="Système Escrow">
      {activeTx && (
        <div className="mb-2.5 flex items-center gap-2 rounded-[11px] border border-gold bg-cream p-3">
          <span className="text-2xl">🔒</span>
          <div>
            <div className="text-[11px] font-semibold text-gold">{activeTx.property_title || "Transaction"}</div>
            <div className="text-[10px] text-gray-500">
              Montant : <b className="text-gold">{activeTx.amount_usd} $</b>
            </div>
          </div>
        </div>
      )}
      {loading ? (
        <p className="text-xs text-gray-400">Chargement...</p>
      ) : (
        <>
          <div className="section-label mb-2">Étapes</div>
          {steps.map((s, i) => (
            <div key={s.title} className="flex items-start gap-2.5 border-b border-[#f8f4ee] py-2">
              <div className={`flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white ${
                step > i ? "bg-forest" : step === i ? "bg-gold" : "bg-gray-300"
              }`}>
                {step > i ? "✓" : i + 1}
              </div>
              <div className="flex-1">
                <div className={`text-[10px] font-semibold ${step > i ? "text-forest" : step === i ? "text-ink" : "text-gray-400"}`}>
                  {s.title}
                </div>
                <div className="text-[9px] text-gray-400">{s.desc}</div>
              </div>
              {step > i && <span className="text-forest">✓</span>}
            </div>
          ))}
          <div className="mt-2">
            {!currentTxId ? (
              <Button onClick={handleCreate} disabled={submitting}>
                Démarrer une transaction
              </Button>
            ) : step < 4 ? (
              <Button onClick={handleAdvance} disabled={submitting}>
                {submitting ? "..." : step === 0 ? "Accepter les termes" : step === 1 ? "Payer via Mobile Money" : "Continuer"}
              </Button>
            ) : (
              <div className="rounded-[10px] bg-[#EAF3DE] p-3.5 text-center">
                <div className="text-2xl">✅</div>
                <div className="mt-1 text-xs font-semibold text-forest">Transaction complète !</div>
              </div>
            )}
          </div>
          {transactions.length > 1 && (
            <div className="mt-4">
              <div className="section-label mb-1">Historique</div>
              {transactions.map((tx) => (
                <button key={tx.id} onClick={() => { setCurrentTxId(tx.id); setStep(tx.current_step - 1); }}
                  className="w-full text-left rounded-card border border-sand p-2 mb-1 text-[10px] hover:bg-cream">
                  {tx.property_title || "Transaction"} — {statusLabel(tx.status)}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </AppShell>
  );
}
