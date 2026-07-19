"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { LatLngBounds } from "leaflet";
import { AdBanner } from "@/components/AdBanner";
import { AppShell } from "@/components/AppShell";
import { CompareFloatingBar } from "@/components/CompareFloatingBar";
import { PropertyCard } from "@/components/PropertyCard";
import { PropertyMap } from "@/components/PropertyMap";
import { getProperties } from "@/lib/api";
import type { Property } from "@/lib/types";

const FILTERS = ["Tous", "Location", "Vente", "Vérifié"] as const;
type Filter = (typeof FILTERS)[number];
const PROPERTY_TYPES = ["", "villa", "apartment", "house", "bureau", "terrain", "commercial"] as const;

export default function SearchPage() {
  const [filter, setFilter] = useState<Filter>("Tous");
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bounds, setBounds] = useState<LatLngBounds | null>(null);
  const [communeFilter, setCommuneFilter] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [bedrooms, setBedrooms] = useState("");
  const [propertyType, setPropertyType] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params: Record<string, string> = {};
    if (filter === "Location") params.listingType = "Location";
    if (filter === "Vente") params.listingType = "Vente";
    if (filter === "Vérifié") params.verified = "true";
    if (communeFilter) params.commune = communeFilter;
    if (propertyType) params.type = propertyType;
    if (bedrooms) params.bedrooms = bedrooms;
    if (priceMin) params.budgetMin = priceMin;
    if (priceMax) params.budgetMax = priceMax;

    try {
      const list = await getProperties(params);
      setProperties(list);
    } catch {
      setError("Impossible de charger les biens. Vérifiez que l'API est démarrée.");
      setProperties([]);
    } finally {
      setLoading(false);
    }
  }, [filter, communeFilter, propertyType, bedrooms, priceMin, priceMax]);

  useEffect(() => { load(); }, [load]);

  const handleBoundsChange = useCallback((b: LatLngBounds) => {
    setBounds(b);
  }, []);

  const listProperties = useMemo(() => {
    if (!bounds) return properties;
    return properties.filter(
      (p) => p.lat == null || p.lng == null || bounds.contains([p.lat, p.lng])
    );
  }, [properties, bounds]);

  const communes = useMemo(() => {
    return Array.from(new Set(properties.map((p) => p.commune).filter(Boolean))).sort();
  }, [properties]);

  const activeFilterCount = [propertyType, bedrooms, priceMin, priceMax].filter(Boolean).length;

  return (
    <AppShell subtitle={`${listProperties.length} résultats`} title="Rechercher">
      <div className="flex items-center gap-2 rounded-[10px] border border-[#e8dcc8] bg-[#f8f4ee] px-3 py-2">
        <span className="text-gray-400">🔍</span>
        <input
          value={communeFilter || ""}
          onChange={(e) => setCommuneFilter(e.target.value || null)}
          placeholder="Commune, quartier..."
          className="flex-1 bg-transparent text-[11px] outline-none placeholder:text-gray-400"
        />
        {communeFilter && (
          <button onClick={() => setCommuneFilter(null)} className="ml-auto rounded-full bg-gold px-2 py-0.5 text-[9px] text-white">
            {communeFilter} ✕
          </button>
        )}
      </div>

      <div className="mt-2 flex items-center gap-1 overflow-x-auto pb-0.5">
        {FILTERS.map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`whitespace-nowrap rounded-full border px-3 py-1 text-[10px] transition-colors ${
              filter === f ? "border-gold bg-gold text-white" : "border-[#e8dcc8] text-gray-500"
            }`}>
            {f}
          </button>
        ))}
        <button onClick={() => setShowFilters(!showFilters)}
          className={`ml-auto flex items-center gap-1 whitespace-nowrap rounded-full border px-3 py-1 text-[10px] transition-colors ${
            showFilters || activeFilterCount > 0 ? "border-gold bg-gold/10 text-gold" : "border-[#e8dcc8] text-gray-500"
          }`}>
          ⚙ Filtres {activeFilterCount > 0 && `(${activeFilterCount})`}
        </button>
      </div>

      {showFilters && (
        <div className="mt-2 rounded-xl border border-[#e8dcc8] bg-white p-3 shadow-sm">
          <div className="grid grid-cols-2 gap-2">
            <select value={propertyType} onChange={(e) => setPropertyType(e.target.value)}
              className="rounded-lg border border-[#e8dcc8] px-2 py-1.5 text-[10px] outline-none focus:border-gold">
              <option value="">Tous types</option>
              {PROPERTY_TYPES.filter(Boolean).map((t) => (
                <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
              ))}
            </select>
            <select value={bedrooms} onChange={(e) => setBedrooms(e.target.value)}
              className="rounded-lg border border-[#e8dcc8] px-2 py-1.5 text-[10px] outline-none focus:border-gold">
              <option value="">Toutes chambres</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={String(n)}>{n} ch{n > 1 ? "s" : ""}</option>
              ))}
            </select>
            <input value={priceMin} onChange={(e) => setPriceMin(e.target.value)} type="number" placeholder="Prix min $"
              className="rounded-lg border border-[#e8dcc8] px-2 py-1.5 text-[10px] outline-none focus:border-gold" />
            <input value={priceMax} onChange={(e) => setPriceMax(e.target.value)} type="number" placeholder="Prix max $"
              className="rounded-lg border border-[#e8dcc8] px-2 py-1.5 text-[10px] outline-none focus:border-gold" />
          </div>
          {communes.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {communes.map((c) => (
                <button key={c} onClick={() => setCommuneFilter(communeFilter === c ? null : c)}
                  className={`rounded-full px-2 py-0.5 text-[9px] transition-colors ${
                    communeFilter === c ? "bg-gold text-white" : "bg-[#f8f4ee] text-gray-500 hover:bg-gold/20"
                  }`}>
                  {c}
                </button>
              ))}
            </div>
          )}
          <button onClick={load}
            className="mt-2 w-full rounded-lg bg-gold py-1.5 text-[11px] font-semibold text-white">
            Appliquer les filtres
          </button>
        </div>
      )}

      <AdBanner position="search_banner" className="my-2.5" />

      <div className="mb-2.5">
        <div className="section-label mb-1">Carte OpenStreetMap</div>
        <PropertyMap properties={properties} onBoundsChange={handleBoundsChange} />
        <div className="mt-1 flex flex-wrap gap-2 text-[8px] text-gray-500">
          {Object.entries({ villa: "Villa", apartment: "Appart", house: "Maison", office: "Bureau" }).map(
            ([type, label]) => (
              <span key={type} className="flex items-center gap-1">
                <span className="inline-block h-2 w-2 rounded-full"
                  style={{ background: type === "villa" ? "#1A7A3C" : type === "apartment" ? "#155FA5" : type === "house" ? "#D47A00" : "#8B5000" }} />
                {label}
              </span>
            )
          )}
        </div>
      </div>

      {loading && (
        <div className="grid grid-cols-2 gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="animate-pulse rounded-xl border border-[#e8dcc8] bg-white p-3">
              <div className="h-20 bg-gray-100 rounded-lg mb-2" />
              <div className="h-3 w-3/4 bg-gray-100 rounded mb-1" />
              <div className="h-2 w-1/2 bg-gray-50 rounded" />
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="mb-2 rounded-card border border-alert/30 bg-white p-4 text-center">
          <p className="mb-2 text-xs text-gray-600">{error}</p>
          <button onClick={load} className="rounded-full bg-gold px-4 py-1.5 text-[10px] font-semibold text-white">
            Réessayer
          </button>
        </div>
      )}

      {!loading && !error && (
        <div className="grid grid-cols-2 gap-2">
          {listProperties.length === 0 ? (
            <div className="col-span-2 py-8 text-center">
              <p className="text-xs text-gray-500">Aucun bien trouvé.</p>
              <p className="text-[10px] text-gray-400 mt-1">Essayez de modifier vos filtres.</p>
            </div>
          ) : (
            listProperties.map((p) => <PropertyCard key={p.id} property={p} compact />)
          )}
        </div>
      )}
      <CompareFloatingBar />
    </AppShell>
  );
}
