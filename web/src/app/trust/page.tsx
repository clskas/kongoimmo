"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { useAuth } from "@/contexts/AuthContext";
import { getVerificationMe, submitVerification } from "@/lib/api";

const levels = [
  { level: 0, label: "Niveau 0 — Inscription", desc: "Compte créé", variant: "danger" as const },
  { level: 1, label: "Niveau 1 — Identité confirmée", desc: "CNI + selfie validés", variant: "info" as const },
  { level: 2, label: "Niveau 2 — Bien certifié", desc: "Titre foncier + visite terrain", variant: "success" as const },
  { level: 3, label: "Niveau 3 — Agence partenaire", desc: "Accréditation KongoImmo officielle", variant: "neutral" as const },
];

export default function TrustPage() {
  const { token, isAuthenticated } = useAuth();
  const [trustLevel, setTrustLevel] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const fetchVerification = async () => {
    if (!token) { setLoading(false); return; }
    try {
      const data = await getVerificationMe(token);
      setTrustLevel(typeof data.trustLevel === "number" ? data.trustLevel : parseInt(data.trustLevel as unknown as string) || 0);
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => { fetchVerification(); }, [token]);

  const handleVerify = async (type: "identity" | "property_title") => {
    if (!token) return;
    setSubmitting(true);
    try {
      await submitVerification(token, type);
      await fetchVerification();
    } catch { /* ignore */ }
    setSubmitting(false);
  };

  return (
    <AppShell subtitle="Système de confiance" title="Vérification identité & biens">
      <div className="section-label mb-2">Votre niveau de vérification</div>
      {loading ? (
        <p className="text-xs text-gray-400">Chargement...</p>
      ) : (
        levels.map((s) => {
          const done = trustLevel >= s.level;
          return (
            <div key={s.level}
              className={`mb-1.5 flex items-start gap-2.5 rounded-[10px] border p-2.5 ${
                done ? "border-forest bg-[#EAF3DE]" : "border-sand bg-white"
              }`}>
              <span className={`text-lg ${done ? "text-forest" : "text-gray-300"}`}>{done ? "✓" : "○"}</span>
              <div className="flex-1">
                <div className={`text-[11px] font-semibold ${done ? "text-forest" : "text-ink"}`}>{s.label}</div>
                <div className="mt-0.5 text-[9px] text-gray-500">{s.desc}</div>
              </div>
              <Badge variant={s.variant} className="text-[8px]">{done ? "✓ Obtenu" : "À faire"}</Badge>
            </div>
          );
        })
      )}
      {isAuthenticated && trustLevel < 3 && (
        <div className="space-y-2 mt-2">
          {trustLevel < 1 && (
            <Button onClick={() => handleVerify("identity")} disabled={submitting}>
              Vérifier mon identité (CNI)
            </Button>
          )}
          {trustLevel >= 1 && trustLevel < 2 && (
            <Button onClick={() => handleVerify("property_title")} disabled={submitting}>
              Certifier un bien
            </Button>
          )}
        </div>
      )}
      {!isAuthenticated && (
        <Link href="/login?redirect=/trust"><Button>Connectez-vous pour vérifier</Button></Link>
      )}
      {trustLevel >= 3 && (
        <div className="mt-2 rounded-[10px] bg-[#EAF3DE] p-3 text-center">
          <div className="text-xl">🥇</div>
          <div className="mt-1 text-xs font-semibold text-forest">Niveau maximum atteint !</div>
        </div>
      )}
      <div className="section-label mb-1.5 mt-3 text-alert">Signalement</div>
      <Link href="/signalement">
        <button type="button"
          className="w-full rounded-[10px] border border-alert bg-[#FCEBEB] py-2.5 text-[11px] font-semibold text-alert">
          ⚠ Signaler une annonce suspecte
        </button>
      </Link>
    </AppShell>
  );
}
