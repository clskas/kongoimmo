"use client";

import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";

const levels = [
  { level: 0, label: "Niveau 0 — Inscription", desc: "Compte créé", variant: "danger" as const, doneAt: 0 },
  { level: 1, label: "Niveau 1 — Identité confirmée", desc: "CNI + selfie validés par agent", variant: "info" as const, doneAt: 1 },
  { level: 2, label: "Niveau 2 — Bien certifié", desc: "Titre foncier + visite terrain", variant: "success" as const, doneAt: 2 },
  { level: 3, label: "Niveau 3 — Agence partenaire", desc: "Accréditation KongoImmo officielle", variant: "neutral" as const, doneAt: 3 },
];

export default function TrustPage() {
  const [trustLevel, setTrustLevel] = useState(0);

  return (
    <AppShell subtitle="Système de confiance" title="Vérification identité & biens">
      <div className="section-label mb-2">Votre niveau de vérification</div>
      {levels.map((s) => {
        const done = trustLevel >= s.doneAt;
        return (
          <div
            key={s.level}
            className={`mb-1.5 flex items-start gap-2.5 rounded-[10px] border p-2.5 ${
              done ? "border-forest bg-[#EAF3DE]" : "border-sand bg-white"
            }`}
          >
            <span className={`text-lg ${done ? "text-forest" : "text-gray-300"}`}>
              {done ? "✓" : "○"}
            </span>
            <div className="flex-1">
              <div className={`text-[11px] font-semibold ${done ? "text-forest" : "text-ink"}`}>
                {s.label}
              </div>
              <div className="mt-0.5 text-[9px] text-gray-500">{s.desc}</div>
            </div>
            <Badge variant={s.variant} className="text-[8px]">
              {done ? "✓ Obtenu" : "À faire"}
            </Badge>
          </div>
        );
      })}
      {trustLevel < 3 ? (
        <Button onClick={() => setTrustLevel((l) => Math.min(3, l + 1))}>
          Passer au niveau {trustLevel + 1} →
        </Button>
      ) : (
        <div className="mt-2 rounded-[10px] bg-[#EAF3DE] p-3 text-center">
          <div className="text-xl">🥇</div>
          <div className="mt-1 text-xs font-semibold text-forest">Niveau maximum atteint !</div>
          <div className="text-[9px] text-gray-500">Agence partenaire KongoImmo</div>
        </div>
      )}
      <div className="section-label mb-1.5 mt-3 text-alert">Signalement</div>
      <button
        type="button"
        className="w-full rounded-[10px] border border-alert bg-[#FCEBEB] py-2.5 text-[11px] font-semibold text-alert"
      >
        ⚠ Signaler une annonce suspecte
      </button>
    </AppShell>
  );
}
