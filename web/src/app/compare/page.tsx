"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { CompareToggle } from "@/components/CompareToggle";
import { useCompare } from "@/contexts/CompareContext";
import { badgeLabel, formatUsd } from "@/lib/format";
import { getProperties } from "@/lib/api";
import type { Property } from "@/lib/types";

export default function ComparePage() {
  const { ids, clear } = useCompare();
  const [properties, setProperties] = useState<Record<string, Property>>({});
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (ids.length === 0) { setLoading(false); return; }
    setLoading(true);
    try {
      const all = await getProperties();
      const map: Record<string, Property> = {};
      for (const p of all) {
        if (ids.includes(p.id)) map[p.id] = p;
      }
      setProperties(map);
    } catch { /* ignore */ }
    setLoading(false);
  }, [ids]);

  useEffect(() => { load(); }, [load]);

  const list = ids.map(id => properties[id]).filter(Boolean);

  return (
    <AppShell title="Comparer des biens">
      {loading && (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="animate-pulse rounded-xl border border-sand bg-white p-3">
              <div className="mb-2 h-20 rounded-lg bg-gray-100" />
              <div className="mb-1 h-3 w-3/4 rounded bg-gray-100" />
              <div className="h-2 w-1/2 rounded bg-gray-50" />
            </div>
          ))}
        </div>
      )}
      {!loading && ids.length === 0 && (
        <div className="py-12 text-center">
          <p className="text-xs text-gray-500">Aucun bien sélectionné.</p>
          <Link href="/search" className="mt-2 inline-block rounded-full bg-gold px-4 py-1.5 text-[10px] font-semibold text-white">
            Rechercher des biens
          </Link>
        </div>
      )}
      {!loading && list.length === 1 && (
        <div className="rounded-xl border border-sand bg-white p-4 text-center">
          <p className="text-xs text-gray-500">Sélectionnez au moins 2 biens pour les comparer.</p>
          <Link href="/search" className="mt-2 inline-block rounded-full bg-gold px-4 py-1.5 text-[10px] font-semibold text-white">
            + Ajouter un bien
          </Link>
        </div>
      )}

      {list.length >= 2 && (
        <>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[10px] text-gray-500">{list.length} biens comparés</span>
            <button onClick={clear} className="rounded-full border border-gray-200 px-3 py-1 text-[9px] text-gray-500 hover:bg-gray-50 transition-colors">
              ✕ Effacer tout
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr className="border-b border-sand">
                  <th className="py-2 pr-3 text-left text-[9px] font-medium uppercase tracking-wider text-gray-400">Caractéristique</th>
                  {list.map(p => (
                    <th key={p.id} className="px-2 py-2 text-center">
                      <div className="flex flex-col items-center gap-1">
                        <Link href={`/properties/${p.id}`} className="font-semibold text-earth hover:text-gold transition-colors truncate max-w-[120px]">
                          {p.title}
                        </Link>
                        <CompareToggle propertyId={p.id} />
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  { label: "Emoji", render: (p: Property) => <span className="text-2xl">{p.emoji}</span> },
                  { label: "Prix", render: (p: Property) => <span className="font-bold text-gold">{formatUsd(p.priceUsd)}{p.listingType === "rent" ? <span className="text-[9px] font-normal text-gray-400">/mois</span> : ""}</span> },
                  { label: "Type", render: (p: Property) => p.propertyType || "-" },
                  { label: "Surface", render: (p: Property) => p.areaSqm ? `${p.areaSqm} m²` : "-" },
                  { label: "Chambres", render: (p: Property) => `${p.bedrooms}` },
                  { label: "Salles de bain", render: (p: Property) => `${p.bathrooms}` },
                  { label: "Commune", render: (p: Property) => <span>📍 {p.commune}</span> },
                  { label: "Quartier", render: (p: Property) => p.addressDetail || "-" },
                  { label: "Statut", render: (p: Property) => p.listingType === "rent" ? "📍 Location" : "💰 Vente" },
                  { label: "Vérification", render: (p: Property) => badgeLabel(p.verificationBadge) },
                  { label: "Description", render: (p: Property) => <div className="max-w-[180px] truncate text-gray-500">{p.description || "-"}</div> },
                ].map(row => (
                  <tr key={row.label} className="border-b border-sand/50 even:bg-cream/30">
                    <td className="py-2 pr-3 text-[9px] font-medium text-gray-500">{row.label}</td>
                    {list.map(p => (
                      <td key={p.id} className="px-2 py-2 text-center">{row.render(p)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </AppShell>
  );
}
