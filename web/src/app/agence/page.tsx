"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { RequireRole } from "@/components/RequireRole";
import { StatCard } from "@/components/StatCard";
import { useAuth } from "@/contexts/AuthContext";
import { getAgencyDashboard } from "@/lib/api";
import { badgeVariant, formatUsd } from "@/lib/format";
import type { AgencyDashboard } from "@/lib/types";

const tierLabel: Record<string, string> = {
  gold: "🥇 Or",
  silver: "🥈 Argent",
  bronze: "🥉 Bronze",
};

function AgenceContent() {
  const { token } = useAuth();
  const [data, setData] = useState<AgencyDashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    getAgencyDashboard(token)
      .then(setData)
      .catch(() => setError("Impossible de charger le dashboard agence."))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return <p className="text-sm text-gray-500">Chargement…</p>;
  }

  if (error || !data) {
    return (
      <div className="text-center">
        <p className="mb-3 text-sm text-alert">{error ?? "Erreur inconnue"}</p>
        <Button onClick={() => window.location.reload()}>Réessayer</Button>
      </div>
    );
  }

  const recent = data.recentProperties ?? [];

  return (
    <>
      <div className="mb-2.5 flex items-center gap-2 rounded-[11px] border border-gold bg-cream p-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-gold text-xl">
          🏢
        </div>
        <div className="flex-1">
          <div className="text-xs font-semibold text-ink">{data.companyName}</div>
          <div className="text-[9px] text-gray-500">Agence partenaire KongoImmo</div>
        </div>
        <Badge variant="neutral" className="text-[8px]">
          {tierLabel[data.partnerTier] ?? data.partnerTier}
        </Badge>
      </div>
      <div className="mb-2.5 grid grid-cols-2 gap-2">
        <StatCard label="Biens portefeuille" value={String(data.portfolioCount)} color="#D47A00" />
        <StatCard label="Transactions/mois" value={String(data.monthlyTransactions)} color="#1A7A3C" />
        <StatCard label="CA mensuel" value={formatUsd(data.monthlyRevenueUsd)} color="#D47A00" />
        <StatCard label="Note clients" value={`${data.clientRating} ⭐`} color="#1A7A3C" />
      </div>
      <div className="mb-2 rounded-card border border-sand p-3">
        <div className="section-label mb-2">Biens récents</div>
        {recent.length === 0 ? (
          <p className="text-[10px] text-gray-500">Aucun bien récent.</p>
        ) : (
          recent.map((b) => (
            <div
              key={b.title}
              className="flex items-center gap-2 border-b border-[#f8f4ee] py-1.5 last:border-0"
            >
              <span className="text-xl">{b.emoji}</span>
              <div className="flex-1">
                <div className="text-[10px] font-semibold text-ink">{b.title}</div>
                <div className="text-[9px] text-gray-500">
                  {formatUsd(b.price_usd)} · {b.commune}
                </div>
              </div>
              <Badge variant={badgeVariant(b.verification_badge)} className="text-[8px]">
                {b.listing_type === "rent" ? "Location" : "Vente"}
              </Badge>
            </div>
          ))
        )}
      </div>
      <Button>📊 Rapport portefeuille complet</Button>
      <Link href="/gestion" className="mt-4 block text-center text-[10px] text-gold">
        ← Retour gestion locative
      </Link>
    </>
  );
}

export default function AgencePage() {
  return (
    <AppShell
      subtitle="Compte Agence Pro"
      title="Dashboard Agence"
      showNav={false}
    >
      <RequireRole roles={["agency", "admin"]}>
        <AgenceContent />
      </RequireRole>
    </AppShell>
  );
}
