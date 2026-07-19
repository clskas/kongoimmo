"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/Button";
import { useAuth } from "@/contexts/AuthContext";
import {
  deletePropertyMedia,
  getOwnerDashboard,
  getPropertyImages,
  mediaUrl,
  uploadPropertyMedia,
} from "@/lib/api";
import type { OwnerDashboard, PropertyImage } from "@/lib/types";

export default function MediasPage() {
  const { token, isAuthenticated } = useAuth();
  const [listings, setListings] = useState<OwnerDashboard["listings"]>([]);
  const [propertyId, setPropertyId] = useState("");
  const [media, setMedia] = useState<PropertyImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    getOwnerDashboard(token)
      .then((d) => {
        setListings(d.listings || []);
        if (d.listings?.[0]?.id) setPropertyId(d.listings[0].id);
      })
      .catch(() => setError("Impossible de charger vos biens."))
      .finally(() => setLoading(false));
  }, [token]);

  const loadMedia = useCallback(async (id: string) => {
    if (!id) {
      setMedia([]);
      return;
    }
    try {
      setMedia(await getPropertyImages(id));
      setError("");
    } catch (e) {
      setMedia([]);
      setError(e instanceof Error ? e.message : "Impossible de charger les médias.");
    }
  }, []);

  useEffect(() => {
    if (propertyId) loadMedia(propertyId);
  }, [propertyId, loadMedia]);

  const onFile = async (file: File | null) => {
    if (!file || !token || !propertyId) return;
    const isVideo = file.type.startsWith("video/");
    const isImage = file.type.startsWith("image/");
    if (!isVideo && !isImage) {
      setMsg("Fichier non supporté (image ou vidéo uniquement).");
      return;
    }
    if (isImage && file.size > 10 * 1024 * 1024) {
      setMsg("Image trop volumineuse (max 10 Mo).");
      return;
    }
    if (isVideo && file.size > 100 * 1024 * 1024) {
      setMsg("Vidéo trop volumineuse (max 100 Mo).");
      return;
    }
    setUploading(true);
    setMsg("");
    try {
      await uploadPropertyMedia(token, propertyId, file);
      setMsg(isVideo ? "Vidéo enregistrée." : "Photo enregistrée.");
      await loadMedia(propertyId);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Échec de l'upload.");
    } finally {
      setUploading(false);
    }
  };

  const onDelete = async (id: string) => {
    if (!token || !propertyId) return;
    if (!confirm("Supprimer ce média ?")) return;
    try {
      await deletePropertyMedia(token, propertyId, id);
      await loadMedia(propertyId);
    } catch {
      alert("Suppression impossible.");
    }
  };

  if (!isAuthenticated) {
    return (
      <AppShell title="Photos & vidéos" showNav={false}>
        <p className="text-sm text-gray-500">Connectez-vous pour gérer les médias de vos biens.</p>
        <Link href="/login" className="mt-3 block text-gold underline">Se connecter</Link>
      </AppShell>
    );
  }

  return (
    <AppShell title="Photos & vidéos" subtitle="Maisons, parcelles…" showNav={false}>
      <p className="mb-3 text-[11px] text-gray-500">
        Ajoutez des photos et des vidéos de visite pour vos biens. Max 10 Mo (photo) / 100 Mo (vidéo).
      </p>

      {loading ? (
        <p className="text-sm text-gray-400">Chargement…</p>
      ) : error ? (
        <p className="text-sm text-alert">{error}</p>
      ) : listings.length === 0 ? (
        <p className="text-sm text-gray-500">
          Aucun bien.{" "}
          <Link href="/publier" className="text-gold underline">Publier une annonce</Link>
        </p>
      ) : (
        <>
          <label className="mb-1 block text-[10px] font-medium uppercase text-gray-400">Bien</label>
          <select
            className="mb-3 w-full rounded-lg border border-sand bg-white px-2 py-2 text-sm"
            value={propertyId}
            onChange={(e) => setPropertyId(e.target.value)}
          >
            {listings.map((l) => (
              <option key={l.id} value={l.id}>
                {l.emoji} {l.title}
              </option>
            ))}
          </select>

          <label className="mb-2 flex cursor-pointer flex-col items-center justify-center rounded-card border border-dashed border-sand bg-cream/40 px-4 py-8 text-center">
            <span className="text-2xl">🎬</span>
            <span className="mt-2 text-sm font-medium text-ink">
              {uploading ? "Envoi en cours…" : "Choisir une photo ou une vidéo"}
            </span>
            <span className="mt-1 text-[10px] text-gray-400">MP4, MOV, WebM · JPG, PNG, WebP</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime,video/webm,video/x-msvideo"
              className="hidden"
              disabled={uploading || !propertyId}
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                e.target.value = "";
                void onFile(f);
              }}
            />
          </label>

          {msg && <p className="mb-3 text-[11px] text-forest">{msg}</p>}

          <div className="section-label mb-2">Médias ({media.length})</div>
          {media.length === 0 ? (
            <p className="text-[11px] text-gray-400">Aucun média pour ce bien.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {media.map((m) => {
                const isVideo = m.media_type === "video";
                const src = mediaUrl(m.url);
                return (
                  <div key={m.id} className="overflow-hidden rounded-lg border border-sand bg-white">
                    <div className="relative aspect-video bg-cream">
                      {isVideo ? (
                        <video src={src} controls className="h-full w-full object-cover" preload="metadata" />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={src} alt="" className="h-full w-full object-cover" />
                      )}
                    </div>
                    <div className="flex items-center justify-between px-2 py-1.5">
                      <span className="text-[9px] text-gray-500">{isVideo ? "Vidéo" : "Photo"}</span>
                      <button
                        type="button"
                        onClick={() => onDelete(m.id)}
                        className="text-[9px] text-alert underline"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <Link href="/gestion" className="mt-4 block">
            <Button variant="secondary" className="w-full">← Retour gestion</Button>
          </Link>
        </>
      )}
    </AppShell>
  );
}
