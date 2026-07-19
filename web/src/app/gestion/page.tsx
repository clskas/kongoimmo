"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { RequireRole } from "@/components/RequireRole";
import { StatCard } from "@/components/StatCard";
import { useAuth } from "@/contexts/AuthContext";
import { getOwnerDashboard } from "@/lib/api";
import { formatUsd } from "@/lib/format";
import type { OwnerDashboard } from "@/lib/types";

function formatMonth(m: string) {
  const d = new Date(m + "-01");
  return d.toLocaleDateString("fr-FR", { month: "short", year: "2-digit" });
}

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

  const chartData = (data.revenueChart ?? []).map((d) => ({
    ...d,
    label: formatMonth(d.month),
  }));

  return (
    <>
      <div className="mb-2.5 grid grid-cols-2 gap-2">
        <StatCard label="Revenus du mois" value={formatUsd(data.monthlyRevenue)} color="#1A7A3C" />
        <StatCard label="En attente" value={formatUsd(data.pendingPayments)} color="#D47A00" />
        <StatCard label="Taux occupation" value={`${data.occupancyRate}%`} color="#1A7A3C" />
        <StatCard label="Biens vacants" value={String(data.vacantProperties)} color="#155FA5" />
      </div>

      <div className="mb-2.5 grid grid-cols-3 gap-2">
        <StatCard label="Vues totales" value={String(data.totalViews ?? 0)} color="#155FA5" />
        <StatCard label="Favoris" value={String(data.totalFavorites ?? 0)} color="#D47A00" />
        <StatCard label="Messages" value={String(data.totalMessages ?? 0)} color="#1A7A3C" />
      </div>

      {chartData.length > 0 && (
        <div className="mb-2 rounded-card border border-sand p-3">
          <div className="section-label mb-2">Revenus mensuels</div>
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e0d8" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 9, fill: "#888" }}
                  tickLine={false}
                  axisLine={{ stroke: "#e5e0d8" }}
                />
                <YAxis
                  tick={{ fontSize: 9, fill: "#888" }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => `${v.toLocaleString("fr-FR")}`}
                />
                <Tooltip
                  formatter={(value) => [formatUsd(Number(value)), "Revenu"]}
                  contentStyle={{
                    fontSize: 10,
                    borderRadius: 8,
                    border: "1px solid #e5e0d8",
                    background: "#fff",
                  }}
                />
                <Bar dataKey="revenue" fill="#1A7A3C" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="mb-2 rounded-card border border-sand p-3">
        <div className="section-label mb-2">Mes biens</div>
        {data.properties.length === 0 ? (
          <p className="text-[10px] text-gray-500">Aucun contrat locatif pour ce compte.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[9px]">
              <thead>
                <tr className="border-b border-[#f8f4ee] text-[8px] uppercase text-gray-400">
                  <th className="pb-1.5 font-medium">Bien</th>
                  <th className="pb-1.5 font-medium">Locataire</th>
                  <th className="pb-1.5 font-medium text-right">Loyer</th>
                  <th className="pb-1.5 font-medium text-right">Statut</th>
                </tr>
              </thead>
              <tbody>
                {data.properties.map((b) => {
                  const paid = b.paymentStatus === "paid";
                  return (
                    <tr
                      key={b.title}
                      className="border-b border-[#f8f4ee] last:border-0"
                    >
                      <td className="flex items-center gap-2 py-2">
                        <div className="flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-lg bg-cream text-sm">
                          {b.emoji}
                        </div>
                        <span className="font-semibold text-ink">{b.title}</span>
                      </td>
                      <td className="py-2 text-gray-500">{b.tenant}</td>
                      <td className="py-2 text-right font-medium text-ink">
                        {formatUsd(parseFloat(b.rent))}
                      </td>
                      <td className="py-2 text-right">
                        <Badge variant={paid ? "success" : "danger"} className="text-[7px]">
                          {paid ? "Payé" : "En retard"}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {data.listings.length > 0 && (
        <div className="mb-2 rounded-card border border-sand p-3">
          <div className="section-label mb-2">Mes annonces</div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[9px]">
              <thead>
                <tr className="border-b border-[#f8f4ee] text-[8px] uppercase text-gray-400">
                  <th className="pb-1.5 font-medium">Annonce</th>
                  <th className="pb-1.5 font-medium">Commune</th>
                  <th className="pb-1.5 font-medium text-right">Prix</th>
                  <th className="pb-1.5 font-medium text-right">Statut</th>
                </tr>
              </thead>
              <tbody>
                {data.listings.map((l) => {
                  const statusColors: Record<string, string> = {
                    pending: "bg-amber-100 text-amber-800",
                    active: "bg-green-100 text-green-800",
                    archived: "bg-gray-100 text-gray-500",
                    rented: "bg-blue-100 text-blue-800",
                  };
                  const statusLabels: Record<string, string> = {
                    pending: "En modération",
                    active: "Active",
                    archived: "Archivée",
                    rented: "Louée",
                  };
                  const color = statusColors[l.status] ?? "bg-gray-100 text-gray-500";
                  const label = statusLabels[l.status] ?? l.status;
                  return (
                    <tr
                      key={l.id}
                      className="border-b border-[#f8f4ee] last:border-0"
                    >
                      <td className="flex items-center gap-2 py-2">
                        <div className="flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-lg bg-cream text-sm">
                          {l.emoji}
                        </div>
                        <span className="font-semibold text-ink">{l.title}</span>
                      </td>
                      <td className="py-2 text-gray-500">{l.commune}</td>
                      <td className="py-2 text-right font-medium text-ink">
                        {formatUsd(l.priceUsd)}
                        {l.listingType === "rent" ? "/mois" : ""}
                      </td>
                      <td className="py-2 text-right">
                        <span className={`rounded px-1.5 py-0.5 text-[7px] font-medium ${color}`}>
                          {label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Button>📄 Rapport mensuel PDF</Button>
      <Link href="/medias" className="mt-1.5 block">
        <Button variant="secondary" className="w-full">🎬 Photos & vidéos</Button>
      </Link>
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
      <RequireRole roles={["owner", "agency", "admin"]}>
        <GestionContent />
      </RequireRole>
    </AppShell>
  );
}
