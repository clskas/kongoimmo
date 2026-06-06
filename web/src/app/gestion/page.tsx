"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { RequireAuth } from "@/components/RequireAuth";
import { StatCard } from "@/components/StatCard";
import { useAuth } from "@/contexts/AuthContext";
import { getOwnerDashboard } from "@/lib/api";
import { formatUsd } from "@/lib/format";
import type { OwnerDashboard } from "@/lib/types";

function GestionContent() {
  const { token, logout } = useAuth();
  const [data, setData] = useState<OwnerDashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    getOwnerDashboard(token)
      .then(setData)
      .catch(() => setError("Impossible de charger le tableau de bord."))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return <p className="text-sm text-gray-500">Chargement du tableau de bord…</p>;
  }

  if (error || !data) {
    return (
      <div className="text-center">
        <p className="mb-3 text-sm text-alert">{error ?? "Erreur inconnue"}</p>
        <Button onClick={() => window.location.reload()}>Réessayer</Button>
      </div>
    );
  }

  return (
    <>
      <div className="mb-2.5 grid grid-cols-2 gap-2">
        <StatCard label="Revenus du mois" value={formatUsd(data.monthlyRevenue)} color="#1A7A3C" />
        <StatCard label="En attente" value={formatUsd(data.pendingPayments)} color="#D47A00" />
        <StatCard label="Taux occupation" value={`${data.occupancyRate}%`} color="#1A7A3C" />
        <StatCard label="Biens vacants" value={String(data.vacantProperties)} color="#155FA5" />
      </div>
      <div className="mb-2 rounded-card border border-sand p-3">
        <div className="section-label mb-2">Mes biens</div>
        {data.properties.length === 0 ? (
          <p className="text-[10px] text-gray-500">Aucun contrat locatif pour ce compte.</p>
        ) : (
          data.properties.map((b) => {
            const paid = b.paymentStatus === "paid";
            return (
              <div
                key={b.title}
                className="flex items-center gap-2 border-b border-[#f8f4ee] py-2 last:border-0"
              >
                <div className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-lg bg-cream text-lg">
                  {b.emoji}
                </div>
                <div className="flex-1">
                  <div className="text-[10px] font-semibold text-ink">{b.title}</div>
                  <div className="text-[9px] text-gray-500">
                    {b.tenant} · {formatUsd(parseFloat(b.rent))}/mois
                  </div>
                </div>
                <Badge variant={paid ? "success" : "danger"} className="text-[8px]">
                  {paid ? "✓ Payé" : "En retard"}
                </Badge>
              </div>
            );
          })
        )}
      </div>
      <Button>📄 Rapport mensuel PDF</Button>
      <Button variant="secondary" className="mt-1.5">
        ➕ Ajouter un bien
      </Button>
      <Link
        href="/agence"
        className="mt-3 block text-center text-[10px] text-info underline"
      >
        Voir dashboard Agence Pro →
      </Link>
      <button
        type="button"
        onClick={logout}
        className="mt-4 block w-full text-center text-[10px] text-gray-500 underline"
      >
        Se déconnecter
      </button>
    </>
  );
}

export default function GestionPage() {
  return (
    <AppShell subtitle="Gestion locative" title="Mes biens">
      <RequireAuth>
        <GestionContent />
      </RequireAuth>
    </AppShell>
  );
}
