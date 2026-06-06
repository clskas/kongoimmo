"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { LatLngBounds } from "leaflet";
import { AppShell } from "@/components/AppShell";
import { PropertyCard } from "@/components/PropertyCard";
import { PropertyMap } from "@/components/PropertyMap";
import { getProperties } from "@/lib/api";
import type { Property } from "@/lib/types";

const filters = ["Tous", "Location", "Vente", "Vérifié"] as const;
type Filter = (typeof filters)[number];

export default function SearchPage() {
  const [filter, setFilter] = useState<Filter>("Tous");
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bounds, setBounds] = useState<LatLngBounds | null>(null);
  const [communeFilter, setCommuneFilter] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params: Record<string, string> = {};
    if (filter === "Location") params.listingType = "Location";
    if (filter === "Vente") params.listingType = "Vente";
    if (filter === "Vérifié") params.verified = "true";
    if (communeFilter) params.commune = communeFilter;

    try {
      const list = await getProperties(params);
      setProperties(list);
    } catch {
      setError("Impossible de charger les biens. Vérifiez que l'API est démarrée.");
      setProperties([]);
    } finally {
      setLoading(false);
    }
  }, [filter, communeFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleBoundsChange = useCallback((b: LatLngBounds) => {
    setBounds(b);
    const visible = properties.filter(
      (p) => p.lat != null && p.lng != null && b.contains([p.lat, p.lng])
    );
    if (visible.length > 0) {
      const communes = Array.from(new Set(visible.map((p) => p.commune)));
      if (communes.length === 1) setCommuneFilter(communes[0]);
    }
  }, [properties]);

  const listProperties = useMemo(() => {
    if (!bounds) return properties;
    return properties.filter(
      (p) =>
        p.lat == null ||
        p.lng == null ||
        bounds.contains([p.lat, p.lng])
    );
  }, [properties, bounds]);

  return (
    <AppShell
      subtitle={`${listProperties.length} résultats`}
      title="Rechercher"
    >
      <div className="mb-2 flex items-center gap-2 rounded-[10px] border border-[#e8dcc8] bg-[#f8f4ee] px-3 py-2">
        <span className="text-gray-400">🔍</span>
        <span className="text-[11px] text-gray-400">Commune, quartier, budget…</span>
        {communeFilter && (
          <button
            type="button"
            onClick={() => setCommuneFilter(null)}
            className="ml-auto whitespace-nowrap rounded-full bg-gold px-2 py-0.5 text-[9px] text-white"
          >
            {communeFilter} ✕
          </button>
        )}
      </div>

      <div className="mb-2.5 flex gap-1 overflow-x-auto pb-0.5">
        {filters.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`whitespace-nowrap rounded-full border px-3 py-1 text-[10px] transition-colors ${
              filter === f
                ? "border-gold bg-gold text-white"
                : "border-[#e8dcc8] text-gray-500"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="mb-2.5">
        <div className="section-label mb-1">Carte OpenStreetMap</div>
        <PropertyMap properties={properties} onBoundsChange={handleBoundsChange} />
        <div className="mt-1 flex flex-wrap gap-2 text-[8px] text-gray-500">
          {Object.entries({ villa: "Villa", apartment: "Appart", house: "Maison", office: "Bureau" }).map(
            ([type, label]) => (
              <span key={type} className="flex items-center gap-1">
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{
                    background:
                      type === "villa"
                        ? "#1A7A3C"
                        : type === "apartment"
                          ? "#155FA5"
                          : type === "house"
                            ? "#D47A00"
                            : "#8B5000",
                  }}
                />
                {label}
              </span>
            )
          )}
        </div>
      </div>

      {loading && (
        <p className="py-4 text-center text-xs text-gray-500">Chargement…</p>
      )}

      {error && (
        <div className="mb-2 rounded-card border border-alert/30 bg-white p-4 text-center">
          <p className="mb-2 text-xs text-gray-600">{error}</p>
          <button
            type="button"
            onClick={load}
            className="rounded-full bg-gold px-4 py-1.5 text-[10px] font-semibold text-white"
          >
            Réessayer
          </button>
        </div>
      )}

      {!loading && !error && (
        <div className="space-y-2">
          {listProperties.length === 0 ? (
            <p className="text-xs text-gray-500">Aucun bien dans cette zone.</p>
          ) : (
            listProperties.map((p) => <PropertyCard key={p.id} property={p} compact />)
          )}
        </div>
      )}
    </AppShell>
  );
}
