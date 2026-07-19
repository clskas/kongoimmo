"use client";
import { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { Badge } from "@/components/Badge";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/Toast";
import { SkeletonCard } from "@/components/Skeleton";
import { statusLabel } from "@/lib/labels";
import {
  getAdminSubscriptionPlans,
  createAdminSubscriptionPlan,
  updateAdminSubscriptionPlan,
  deleteAdminSubscriptionPlan,
  getAdminSubscriptions,
  updateAdminSubscriptionStatus,
} from "@/lib/api";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Plan = any;
type Sub = any;

const EMPTY_FORM = {
  name: "",
  description: "",
  priceUsd: 0,
  durationDays: 30,
  features: "",
  maxProperties: 5,
  maxAds: 3,
  prioritySupport: false,
  isActive: true,
  sortOrder: 0,
};

export default function AdminAbonnementsPage() {
  const { token } = useAuth();
  const { toast } = useToast();
  const [tab, setTab] = useState<"plans" | "subscribers">("plans");
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subs, setSubs] = useState<Sub[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const loadPlans = async () => {
    if (!token) return;
    try {
      setPlans(await getAdminSubscriptionPlans(token));
    } catch {
      toast("Impossible de charger les plans", "error");
    }
  };

  const loadSubs = async () => {
    if (!token) return;
    try {
      setSubs(await getAdminSubscriptions(token));
    } catch {
      toast("Impossible de charger les abonnés", "error");
    }
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      await Promise.all([loadPlans(), loadSubs()]);
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleSubmit = async () => {
    if (!token || !form.name) return;
    const payload = {
      name: form.name,
      description: form.description,
      priceUsd: form.priceUsd,
      durationDays: form.durationDays,
      features: form.features.split(",").map((f) => f.trim()).filter(Boolean),
      maxProperties: form.maxProperties,
      maxAds: form.maxAds,
      prioritySupport: form.prioritySupport,
      isActive: form.isActive,
      sortOrder: form.sortOrder,
    };
    try {
      if (editId) await updateAdminSubscriptionPlan(token, editId, payload);
      else await createAdminSubscriptionPlan(token, payload);
      setShowForm(false);
      setEditId(null);
      setForm(EMPTY_FORM);
      toast(editId ? "Plan modifié" : "Plan créé");
      await loadPlans();
    } catch {
      toast("Enregistrement impossible. Vérifiez les champs.", "error");
    }
  };

  const handleDelete = async (id: string) => {
    if (!token || !confirm("Désactiver ou supprimer ce plan ?")) return;
    try {
      await deleteAdminSubscriptionPlan(token, id);
      toast("Plan mis à jour");
      await loadPlans();
    } catch {
      toast("Suppression impossible", "error");
    }
  };

  const startEdit = (p: Plan) => {
    setForm({
      name: p.name || "",
      description: p.description || "",
      priceUsd: Number(p.price_usd) || 0,
      durationDays: p.duration_days || 30,
      features: Array.isArray(p.features) ? p.features.join(", ") : "",
      maxProperties: p.max_properties ?? 5,
      maxAds: p.max_ads ?? 3,
      prioritySupport: !!p.priority_support,
      isActive: p.is_active !== false,
      sortOrder: p.sort_order || 0,
    });
    setEditId(p.id);
    setShowForm(true);
  };

  const changeSubStatus = async (id: string, status: string) => {
    if (!token) return;
    try {
      await updateAdminSubscriptionStatus(token, id, status);
      toast("Statut mis à jour");
      await loadSubs();
    } catch {
      toast("Mise à jour du statut impossible", "error");
    }
  };

  return (
    <AdminShell title="Gestion des abonnements">
      <div className="mb-4 flex gap-2">
        <button
          onClick={() => setTab("plans")}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium ${tab === "plans" ? "bg-gold text-white" : "bg-white border border-sand"}`}
        >
          Plans
        </button>
        <button
          onClick={() => setTab("subscribers")}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium ${tab === "subscribers" ? "bg-gold text-white" : "bg-white border border-sand"}`}
        >
          Abonnés ({subs.length})
        </button>
        {tab === "plans" && (
          <button
            onClick={() => {
              setShowForm(true);
              setEditId(null);
              setForm(EMPTY_FORM);
            }}
            className="ml-auto rounded-lg bg-gold px-4 py-1.5 text-xs font-medium text-white hover:opacity-90"
          >
            Nouveau plan
          </button>
        )}
      </div>

      {tab === "plans" && showForm && (
        <div className="mb-4 space-y-3 rounded-lg border border-gold bg-cream p-4 shadow-sm">
          <div className="grid grid-cols-2 gap-3">
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nom du plan"
              className="rounded-lg border border-sand bg-white px-3 py-2 text-xs outline-none focus:border-gold" />
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description"
              className="rounded-lg border border-sand bg-white px-3 py-2 text-xs outline-none focus:border-gold" />
            <input type="number" value={form.priceUsd} onChange={(e) => setForm({ ...form, priceUsd: +e.target.value })} placeholder="Prix (USD)"
              className="rounded-lg border border-sand bg-white px-3 py-2 text-xs outline-none focus:border-gold" />
            <input type="number" value={form.durationDays} onChange={(e) => setForm({ ...form, durationDays: +e.target.value })} placeholder="Durée (jours)"
              className="rounded-lg border border-sand bg-white px-3 py-2 text-xs outline-none focus:border-gold" />
            <input value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} placeholder="Fonctionnalités (virgules)"
              className="rounded-lg border border-sand bg-white px-3 py-2 text-xs outline-none focus:border-gold" />
            <input type="number" value={form.maxProperties} onChange={(e) => setForm({ ...form, maxProperties: +e.target.value })} placeholder="Max biens"
              className="rounded-lg border border-sand bg-white px-3 py-2 text-xs outline-none focus:border-gold" />
            <input type="number" value={form.maxAds} onChange={(e) => setForm({ ...form, maxAds: +e.target.value })} placeholder="Max annonces"
              className="rounded-lg border border-sand bg-white px-3 py-2 text-xs outline-none focus:border-gold" />
            <input type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: +e.target.value })} placeholder="Ordre"
              className="rounded-lg border border-sand bg-white px-3 py-2 text-xs outline-none focus:border-gold" />
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1.5 text-xs">
                <input type="checkbox" checked={form.prioritySupport} onChange={(e) => setForm({ ...form, prioritySupport: e.target.checked })} className="accent-gold" />
                Support prioritaire
              </label>
              <label className="flex items-center gap-1.5 text-xs">
                <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="accent-gold" />
                Actif
              </label>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleSubmit} className="rounded-lg bg-forest px-4 py-2 text-xs font-medium text-white hover:opacity-90">
              {editId ? "Modifier" : "Créer"}
            </button>
            <button onClick={() => { setShowForm(false); setEditId(null); setForm(EMPTY_FORM); }}
              className="rounded-lg border border-gray-300 px-4 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100">
              Annuler
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <SkeletonCard count={4} />
      ) : tab === "plans" ? (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-sand text-left text-gray-500">
                <th className="pb-2 font-medium">Nom</th>
                <th className="pb-2 font-medium">Description</th>
                <th className="pb-2 font-medium text-right">Prix</th>
                <th className="pb-2 font-medium text-right">Durée</th>
                <th className="pb-2 font-medium text-center">Statut</th>
                <th className="pb-2 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {plans.map((p) => (
                <tr key={p.id} className="border-b border-sand/50 hover:bg-cream/30">
                  <td className="py-2.5 font-semibold text-gray-800">{p.name}</td>
                  <td className="max-w-[200px] truncate py-2.5 text-gray-500">{p.description || "—"}</td>
                  <td className="py-2.5 text-right font-medium text-forest">${p.price_usd}</td>
                  <td className="py-2.5 text-right">{p.duration_days}j</td>
                  <td className="py-2.5 text-center">
                    <Badge variant={p.is_active !== false ? "success" : "neutral"}>
                      {p.is_active !== false ? "Actif" : "Inactif"}
                    </Badge>
                  </td>
                  <td className="py-2.5 text-right">
                    <div className="flex justify-end gap-1">
                      <button onClick={() => startEdit(p)} className="rounded bg-cream px-2 py-1 text-[10px] text-gold hover:bg-gold hover:text-white">Modifier</button>
                      <button onClick={() => handleDelete(p.id)} className="rounded bg-red-50 px-2 py-1 text-[10px] text-alert hover:bg-alert hover:text-white">Supprimer</button>
                    </div>
                  </td>
                </tr>
              ))}
              {plans.length === 0 && (
                <tr><td colSpan={6} className="py-8 text-center text-gray-400">Aucun plan trouvé</td></tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-sand text-left text-gray-500">
                <th className="pb-2 font-medium">Utilisateur</th>
                <th className="pb-2 font-medium">Téléphone</th>
                <th className="pb-2 font-medium">Plan</th>
                <th className="pb-2 font-medium">Expire</th>
                <th className="pb-2 font-medium text-center">Statut</th>
                <th className="pb-2 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {subs.map((s) => (
                <tr key={s.id} className="border-b border-sand/50 hover:bg-cream/30">
                  <td className="py-2.5 font-medium">{s.user_name || "—"}</td>
                  <td className="py-2.5 text-gray-500">{s.phone}</td>
                  <td className="py-2.5">{s.plan_name}</td>
                  <td className="py-2.5">{s.expires_at ? new Date(s.expires_at).toLocaleDateString("fr-FR") : "—"}</td>
                  <td className="py-2.5 text-center">
                    <Badge variant={s.status === "active" ? "success" : s.status === "cancelled" ? "danger" : "neutral"}>
                      {statusLabel(s.status)}
                    </Badge>
                  </td>
                  <td className="py-2.5 text-right">
                    <select
                      value={s.status}
                      onChange={(e) => changeSubStatus(s.id, e.target.value)}
                      className="rounded border border-sand bg-white px-2 py-1 text-[10px]"
                    >
                      <option value="active">Actif</option>
                      <option value="trial">Essai</option>
                      <option value="cancelled">Annulé</option>
                      <option value="expired">Expiré</option>
                    </select>
                  </td>
                </tr>
              ))}
              {subs.length === 0 && (
                <tr><td colSpan={6} className="py-8 text-center text-gray-400">Aucun abonné</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
}
