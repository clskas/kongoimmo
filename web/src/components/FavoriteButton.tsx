"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { addFavorite, removeFavorite } from "@/lib/api";

type Props = { propertyId: string };

export function FavoriteButton({ propertyId }: Props) {
  const { token, isAuthenticated } = useAuth();
  const [favorited, setFavorited] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token) return;
    fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}/favorites`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((list: Array<{ id: string }>) => {
        setFavorited(list.some((p) => p.id === propertyId));
      })
      .catch(() => {});
  }, [token, propertyId]);

  async function toggle() {
    if (!token) return;
    setLoading(true);
    try {
      if (favorited) {
        await removeFavorite(token, propertyId);
        setFavorited(false);
      } else {
        await addFavorite(token, propertyId);
        setFavorited(true);
      }
    } finally {
      setLoading(false);
    }
  }

  if (!isAuthenticated) return null;

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={loading}
      className="mt-1.5 w-full rounded-full border border-sand py-2 text-[10px] font-semibold text-earth transition-colors hover:bg-cream disabled:opacity-50"
    >
      {loading ? "…" : favorited ? "♥ Retirer des favoris" : "♡ Ajouter aux favoris"}
    </button>
  );
}
