"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/Button";
import { Badge } from "@/components/Badge";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/Toast";
import { getSubscriptionPlans, getMySubscription, subscribeToPlan } from "@/lib/api";

/* eslint-disable @typescript-eslint/no-explicit-any */

export default function TarifsPage() {
  const { token, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [plans, setPlans] = useState<any[]>([]);
  const [mine, setMine] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const list = await getSubscriptionPlans();
        setPlans(list);
        if (token) setMine(await getMySubscription(token));
      } catch {
        toast("Impossible de charger les tarifs", "error");
      } finally {
        setLoading(false);
      }
    })();
  }, [token, toast]);

  const subscribe = async (planId: string) => {
    if (!token) {
      toast("Connectez-vous pour souscrire", "error");
      return;
    }
    setBusy(planId);
    try {
      const res = await subscribeToPlan(token, planId);
      if (res?.payment && res.payment.status !== "completed") {
        toast("Paiement initié — confirmation en cours");
      } else {
        toast(`Abonnement ${res.planName || ""} activé`);
        setMine(await getMySubscription(token));
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : "Souscription impossible", "error");
    } finally {
      setBusy(null);
    }
  };

  return (
    <AppShell subtitle="Offres" title="Tarifs & abonnements">
      {mine && (
        <div className="mb-4 rounded-[11px] border border-gold/40 bg-cream p-3 text-xs">
          <div className="font-semibold text-earth">Votre abonnement actuel</div>
          <div className="mt-1 text-gray-600">
            {mine.plan_name} — expire le{" "}
            {mine.expires_at ? new Date(mine.expires_at).toLocaleDateString("fr-FR") : "—"}
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-xs text-gray-500">Chargement des offres…</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {plans.map((p) => (
            <div key={p.id} className="rounded-[11px] border border-sand bg-white p-4">
              <div className="mb-1 flex items-center justify-between">
                <h3 className="text-sm font-bold text-earth">{p.name}</h3>
                <Badge variant="success">${Number(p.price_usd).toFixed(0)}/mois</Badge>
              </div>
              <p className="mb-2 text-[11px] text-gray-500">{p.description}</p>
              <ul className="mb-3 space-y-1 text-[10px] text-gray-600">
                {(Array.isArray(p.features) ? p.features : []).map((f: string) => (
                  <li key={f}>• {f}</li>
                ))}
                <li>• Durée : {p.duration_days} jours</li>
              </ul>
              {isAuthenticated ? (
                <Button
                  disabled={busy === p.id || mine?.plan_id === p.id}
                  onClick={() => subscribe(p.id)}
                >
                  {mine?.plan_id === p.id ? "Plan actuel" : busy === p.id ? "Paiement…" : "Souscrire"}
                </Button>
              ) : (
                <Link href="/login?redirect=/tarifs">
                  <Button>Se connecter pour souscrire</Button>
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
      {plans.length === 0 && !loading && (
        <p className="text-xs text-gray-500">Aucune offre disponible pour le moment.</p>
      )}
    </AppShell>
  );
}
