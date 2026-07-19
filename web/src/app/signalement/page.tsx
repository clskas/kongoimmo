"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/Button";
import { useAuth } from "@/contexts/AuthContext";
import { createReport } from "@/lib/api";

function SignalementForm() {
  const searchParams = useSearchParams();
  const propertyId = searchParams.get("propertyId") || undefined;
  const { token, isAuthenticated } = useAuth();
  const [reason, setReason] = useState("fake_listing");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSubmitting(true);
    setError("");
    try {
      await createReport(token, { propertyId, reason, description });
      setDone(true);
    } catch {
      setError("Erreur lors de l'envoi du signalement.");
    }
    setSubmitting(false);
  };

  if (!isAuthenticated) {
    return (
      <AppShell title="Signaler">
        <p className="text-sm text-gray-500">Connectez-vous pour signaler une annonce.</p>
        <Link href="/login?redirect=/signalement"><Button>Se connecter</Button></Link>
      </AppShell>
    );
  }

  if (done) {
    return (
      <AppShell title="Signalement envoyé">
        <p className="text-sm text-green-600">Merci. Notre équipe va examiner votre signalement.</p>
         <Link href="/home"><Button variant="secondary" className="mt-3">Retour à l&apos;accueil</Button></Link>
      </AppShell>
    );
  }

  return (
    <AppShell title="Signaler une annonce">
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="text-[10px] font-semibold uppercase text-gray-500">Motif *</label>
          <select value={reason} onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-card border border-sand px-3 py-2 text-xs outline-none focus:border-gold">
            <option value="fake_listing">Annonce frauduleuse</option>
            <option value="fraud">Arnaque</option>
            <option value="harassment">Harcèlement</option>
            <option value="other">Autre</option>
          </select>
        </div>
        <div>
          <label className="text-[10px] font-semibold uppercase text-gray-500">Description</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4}
            placeholder="Décrivez le problème..."
            className="w-full rounded-card border border-sand px-3 py-2 text-xs outline-none focus:border-gold" />
        </div>
        {error && <p className="text-xs text-red-500">{error}</p>}
        <Button disabled={submitting}>{submitting ? "Envoi..." : "Envoyer le signalement"}</Button>
      </form>
    </AppShell>
  );
}

export default function SignalementPage() {
  return (
    <Suspense fallback={<AppShell title="Signaler"><p className="text-sm text-gray-500">Chargement...</p></AppShell>}>
      <SignalementForm />
    </Suspense>
  );
}
