"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { PropertyCard } from "@/components/PropertyCard";
import { RequireAuth } from "@/components/RequireAuth";
import { useAuth } from "@/contexts/AuthContext";
import { getFavorites } from "@/lib/api";
import type { Property } from "@/lib/types";

function FavoritesContent() {
  const { token } = useAuth();
  const [items, setItems] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    getFavorites(token)
      .then(setItems)
      .catch(() => setError("Impossible de charger vos favoris."))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) return <p className="text-sm text-gray-500">Chargement…</p>;
  if (error) return <p className="text-sm text-alert">{error}</p>;

  return (
    <>
      {items.length === 0 ? (
        <p className="text-xs text-gray-500">
          Aucun favori.{" "}
          <Link href="/search" className="text-gold underline">
            Parcourir les biens
          </Link>
        </p>
      ) : (
        items.map((p) => <PropertyCard key={p.id} property={p} compact />)
      )}
    </>
  );
}

export default function FavoritesPage() {
  return (
    <AppShell subtitle="Vos biens sauvegardés" title="Favoris">
      <RequireAuth>
        <FavoritesContent />
      </RequireAuth>
    </AppShell>
  );
}
