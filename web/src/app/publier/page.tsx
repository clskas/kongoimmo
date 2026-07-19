"use client";
import { useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/Button";
import { RequireRole } from "@/components/RequireRole";
import { useAuth } from "@/contexts/AuthContext";
import { createProperty } from "@/lib/api";

const COMMUNES = ["Gombe", "Ngaliema", "Limete", "Kinshasa", "Kasa-Vubu", "Bandalungwa", "Barumbu", "Bumbu", "Kalembe", "Kalamu", "Kampemba", "Kokolo", "Lemba", "Makala", "Maluku", "Masina", "Matete", "Mont Ngafula", "Ndjili", "Ngaba", "Nsele", "Selembao"];

function PublierForm() {
  const { token } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    title: "", description: "", propertyType: "apartment", listingType: "rent",
    commune: "Gombe", addressDetail: "", lat: -4.3217, lng: 15.3075,
    bedrooms: 1, bathrooms: 1, areaSqm: 50, priceUsd: 500, amenities: "", emoji: "🏠",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSubmitting(true);
    setError("");
    try {
      const amenitiesList = form.amenities.split(",").map((a) => a.trim()).filter(Boolean);
      await createProperty(token, {
        ...form,
        amenities: amenitiesList,
        areaSqm: form.areaSqm || undefined,
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de la publication. Vérifiez les champs.");
    }
    setSubmitting(false);
  };

  if (done) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <span className="text-4xl mb-3">✅</span>
        <p className="text-sm font-semibold text-earth mb-1">Votre annonce a été soumise !</p>
        <p className="text-xs text-gray-500 max-w-xs">
          Un administrateur va la vérifier sous 24h. Vous recevrez une notification dès qu&apos;elle sera publiée.
        </p>
        <div className="mt-6 flex gap-3">
          <Link href="/"><button className="rounded-lg bg-gold px-4 py-2 text-xs font-medium text-white hover:opacity-90">Retour à l&apos;accueil</button></Link>
          <button onClick={() => { setDone(false); setForm({ ...form, title: "", description: "" }); }}
            className="rounded-lg border border-sand px-4 py-2 text-xs font-medium text-gray-600 hover:bg-cream transition-colors">
            Publier une autre
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label className="text-[10px] font-semibold uppercase text-gray-500">Titre *</label>
        <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required
          className="w-full rounded-card border border-sand px-3 py-2 text-xs outline-none focus:border-gold" />
      </div>
      <div className="flex gap-2">
        <div className="flex-1">
          <label className="text-[10px] font-semibold uppercase text-gray-500">Type</label>
          <select value={form.propertyType} onChange={(e) => setForm({ ...form, propertyType: e.target.value })}
            className="w-full rounded-card border border-sand px-3 py-2 text-xs outline-none focus:border-gold">
            <option value="apartment">Appartement</option>
            <option value="villa">Villa</option>
            <option value="house">Maison</option>
            <option value="office">Bureau</option>
            <option value="land">Terrain</option>
            <option value="commercial">Commercial</option>
          </select>
        </div>
        <div className="flex-1">
          <label className="text-[10px] font-semibold uppercase text-gray-500">Transaction</label>
          <select value={form.listingType} onChange={(e) => setForm({ ...form, listingType: e.target.value })}
            className="w-full rounded-card border border-sand px-3 py-2 text-xs outline-none focus:border-gold">
            <option value="rent">Location</option>
            <option value="sale">Vente</option>
          </select>
        </div>
      </div>
      <div>
        <label className="text-[10px] font-semibold uppercase text-gray-500">Commune *</label>
        <select value={form.commune} onChange={(e) => setForm({ ...form, commune: e.target.value })}
          className="w-full rounded-card border border-sand px-3 py-2 text-xs outline-none focus:border-gold">
          {COMMUNES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div>
        <label className="text-[10px] font-semibold uppercase text-gray-500">Adresse</label>
        <input value={form.addressDetail} onChange={(e) => setForm({ ...form, addressDetail: e.target.value })}
          className="w-full rounded-card border border-sand px-3 py-2 text-xs outline-none focus:border-gold" />
      </div>
      <div className="flex gap-2">
        <div className="flex-1">
          <label className="text-[10px] font-semibold uppercase text-gray-500">Latitude</label>
          <input type="number" step="any" value={form.lat} onChange={(e) => setForm({ ...form, lat: +e.target.value })} required
            className="w-full rounded-card border border-sand px-3 py-2 text-xs outline-none focus:border-gold" />
        </div>
        <div className="flex-1">
          <label className="text-[10px] font-semibold uppercase text-gray-500">Longitude</label>
          <input type="number" step="any" value={form.lng} onChange={(e) => setForm({ ...form, lng: +e.target.value })} required
            className="w-full rounded-card border border-sand px-3 py-2 text-xs outline-none focus:border-gold" />
        </div>
      </div>
      <div className="flex gap-2">
        <div className="flex-1">
          <label className="text-[10px] font-semibold uppercase text-gray-500">Prix (USD) *</label>
          <input type="number" value={form.priceUsd} onChange={(e) => setForm({ ...form, priceUsd: +e.target.value })} required min={1}
            className="w-full rounded-card border border-sand px-3 py-2 text-xs outline-none focus:border-gold" />
        </div>
        <div className="flex-1">
          <label className="text-[10px] font-semibold uppercase text-gray-500">Surface (m²)</label>
          <input type="number" value={form.areaSqm} onChange={(e) => setForm({ ...form, areaSqm: +e.target.value })}
            className="w-full rounded-card border border-sand px-3 py-2 text-xs outline-none focus:border-gold" />
        </div>
      </div>
      <div className="flex gap-2">
        <div className="flex-1">
          <label className="text-[10px] font-semibold uppercase text-gray-500">Chambres</label>
          <input type="number" value={form.bedrooms} onChange={(e) => setForm({ ...form, bedrooms: +e.target.value })} min={0}
            className="w-full rounded-card border border-sand px-3 py-2 text-xs outline-none focus:border-gold" />
        </div>
        <div className="flex-1">
          <label className="text-[10px] font-semibold uppercase text-gray-500">Salles de bain</label>
          <input type="number" value={form.bathrooms} onChange={(e) => setForm({ ...form, bathrooms: +e.target.value })} min={0}
            className="w-full rounded-card border border-sand px-3 py-2 text-xs outline-none focus:border-gold" />
        </div>
      </div>
      <div>
        <label className="text-[10px] font-semibold uppercase text-gray-500">Description</label>
        <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3}
          className="w-full rounded-card border border-sand px-3 py-2 text-xs outline-none focus:border-gold" />
      </div>
      <div>
        <label className="text-[10px] font-semibold uppercase text-gray-500">Équipements (séparés par des virgules)</label>
        <input value={form.amenities} onChange={(e) => setForm({ ...form, amenities: e.target.value })}
          placeholder="Eau courante, Électricité, Parking"
          className="w-full rounded-card border border-sand px-3 py-2 text-xs outline-none focus:border-gold" />
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
      <Button disabled={submitting}>{submitting ? "Publication..." : "Publier l'annonce"}</Button>
    </form>
  );
}

export default function PublierPage() {
  return (
    <AppShell title="Publier une annonce">
      <RequireRole roles={["owner", "agency", "admin"]}>
        <PublierForm />
      </RequireRole>
    </AppShell>
  );
}
