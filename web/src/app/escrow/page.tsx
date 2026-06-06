"use client";

import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/Button";

const steps = [
  { title: "Accord des parties", desc: "Termes validés dans l'app" },
  { title: "Paiement Mobile Money", desc: "M-Pesa · Airtel · Orange Money" },
  { title: "Séquestre 48h", desc: "KongoImmo conserve les fonds" },
  { title: "Confirmation remise clés", desc: "Locataire confirme l'accès au bien" },
  { title: "Libération des fonds", desc: "Propriétaire reçoit le loyer (−2.5%)" },
];

const actionLabels = [
  "Démarrer la transaction",
  "Payer via M-Pesa →",
  "Confirmer séquestre →",
  "Confirmer réception clés →",
  "Libérer les fonds →",
];

export default function EscrowPage() {
  const [step, setStep] = useState(0);

  return (
    <AppShell subtitle="Paiement sécurisé" title="Système Escrow KongoImmo">
      <div className="mb-2.5 flex items-center gap-2 rounded-[11px] border border-gold bg-cream p-3">
        <span className="text-2xl">🔒</span>
        <div>
          <div className="text-[11px] font-semibold text-gold">Villa F4 — Gombe</div>
          <div className="text-[10px] text-gray-500">
            Loyer : <b className="text-gold">1 200 $</b> · Jean K.
          </div>
        </div>
      </div>
      <div className="section-label mb-2">Étapes de la transaction</div>
      {steps.map((s, i) => (
        <div
          key={s.title}
          className="flex items-start gap-2.5 border-b border-[#f8f4ee] py-2"
        >
          <div
            className={`flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white ${
              step > i ? "bg-forest" : step === i ? "bg-gold" : "bg-gray-300"
            }`}
          >
            {step > i ? "✓" : i + 1}
          </div>
          <div className="flex-1">
            <div
              className={`text-[10px] font-semibold ${
                step > i ? "text-forest" : step === i ? "text-ink" : "text-gray-400"
              }`}
            >
              {s.title}
            </div>
            <div className="text-[9px] text-gray-400">{s.desc}</div>
          </div>
          {step > i && <span className="text-forest">✓</span>}
        </div>
      ))}
      <div className="mt-2">
        {step < 5 ? (
          <Button onClick={() => setStep((s) => Math.min(5, s + 1))}>
            {actionLabels[step]}
          </Button>
        ) : (
          <div className="rounded-[10px] bg-[#EAF3DE] p-3.5 text-center">
            <div className="text-2xl">✅</div>
            <div className="mt-1 text-xs font-semibold text-forest">Transaction complète !</div>
            <div className="text-[9px] text-gray-500">Quittance PDF envoyée par SMS</div>
          </div>
        )}
        {step > 0 && (
          <Button variant="secondary" className="mt-1.5" onClick={() => setStep(0)}>
            ↺ Recommencer la démo
          </Button>
        )}
      </div>
    </AppShell>
  );
}
