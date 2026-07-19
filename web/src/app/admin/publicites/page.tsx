"use client";
import { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { Badge } from "@/components/Badge";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/i18n/context";
import { useToast } from "@/components/Toast";
import { SkeletonCard } from "@/components/Skeleton";
import { getAllAdvertisements, createAdvertisement, updateAdvertisement, deleteAdvertisement } from "@/lib/api";
import type { Advertisement } from "@/lib/types";

const BADGE_MAP: Record<string, "success" | "danger" | "neutral"> = {
  active: "success", inactive: "neutral", expired: "danger",
};

const EMPTY_FORM = { title: "", imageUrl: "", linkUrl: "", position: "home_banner", sortOrder: 0 };

export default function AdminAdsPage() {
  const { t } = useI18n();
  const { token, user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [statusFilter, setStatusFilter] = useState("all");

  const load = async () => {
    if (!token) return;
    try { setAds(await getAllAdvertisements(token)); } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleSubmit = async () => {
    if (!token || !form.title || !form.imageUrl) return;
    try {
      if (editId) await updateAdvertisement(token, editId, form);
      else await createAdvertisement(token, form);
      setShowForm(false); setEditId(null); setForm(EMPTY_FORM);
      await load();
    } catch { toast("Erreur lors de l'enregistrement", "error"); }
  };

  const handleDelete = async (id: string) => {
    if (!token || !confirm(t.admin.adsPage.confirmDelete)) return;
    await deleteAdvertisement(token, id);
    await load();
  };

  const startEdit = (ad: Advertisement) => {
    setForm({ title: ad.title, imageUrl: ad.image_url, linkUrl: ad.link_url || "", position: ad.position, sortOrder: ad.sort_order });
    setEditId(ad.id); setShowForm(true);
  };

  if (!isAuthenticated || user?.role !== "admin") {
    return <AdminShell title={t.admin.accessDenied}><p className="text-sm text-red-500">{t.admin.accessReservedShort}</p></AdminShell>;
  }

  const filtered = statusFilter === "all" ? ads : ads.filter((a) => a.status === statusFilter);

  return (
    <AdminShell title={t.admin.adsPage.title}>
      <div className="flex items-center gap-3 mb-4">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-sand px-3 py-1.5 text-xs outline-none focus:border-gold">
          <option value="all">{t.admin.status.allStatuses}</option>
          <option value="active">{t.admin.status.active}</option>
          <option value="inactive">{t.admin.status.inactive}</option>
          <option value="expired">{t.admin.status.expired}</option>
        </select>
        <button onClick={() => { setShowForm(true); setEditId(null); setForm(EMPTY_FORM); }}
          className="ml-auto rounded-lg bg-gold px-4 py-1.5 text-xs font-medium text-white hover:opacity-90">
          {t.admin.actions.newAdvertisement}
        </button>
      </div>

      {showForm && (
        <div className="rounded-lg border border-gold bg-cream p-4 mb-4 space-y-3 shadow-sm">
          <div className="grid grid-cols-2 gap-3">
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder={t.admin.adsPage.form.titlePlaceholder}
              className="rounded-lg border border-sand bg-white px-3 py-2 text-xs outline-none focus:border-gold" />
            <input value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder={t.admin.adsPage.form.imageUrlPlaceholder}
              className="rounded-lg border border-sand bg-white px-3 py-2 text-xs outline-none focus:border-gold" />
            <input value={form.linkUrl} onChange={(e) => setForm({ ...form, linkUrl: e.target.value })} placeholder={t.admin.adsPage.form.linkUrlPlaceholder}
              className="rounded-lg border border-sand bg-white px-3 py-2 text-xs outline-none focus:border-gold" />
            <div className="flex gap-2">
              <select value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })}
                className="flex-1 rounded-lg border border-sand bg-white px-3 py-2 text-xs outline-none focus:border-gold">
                {Object.entries(t.admin.adsPage.positions as Record<string, string>).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <input type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: +e.target.value })} placeholder={t.admin.adsPage.form.sortOrderPlaceholder}
                className="w-20 rounded-lg border border-sand bg-white px-3 py-2 text-xs outline-none focus:border-gold" />
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleSubmit}
              className="rounded-lg bg-forest px-4 py-2 text-xs font-medium text-white hover:opacity-90">
              {editId ? t.admin.actions.edit : t.admin.actions.create}
            </button>
            <button onClick={() => { setShowForm(false); setEditId(null); setForm(EMPTY_FORM); }}
              className="rounded-lg border border-gray-300 px-4 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 transition-colors">
              {t.admin.actions.cancel}
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <SkeletonCard count={4} />
      ) : (
        <div className="space-y-3">
          {filtered.map((ad) => (
            <div key={ad.id} className="rounded-lg border bg-white p-4 shadow-sm">
              <div className="flex gap-3">
                {ad.image_url && (
                  <img src={ad.image_url} alt="" className="w-24 h-16 rounded-lg object-cover border" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-gray-800">{ad.title}</span>
                    <Badge variant={BADGE_MAP[ad.status]}>{(t.admin.status as Record<string, string>)[ad.status] || ad.status}</Badge>
                  </div>
                  <div className="flex gap-3 mt-1 text-[10px] text-gray-500">
                    <span>{(t.admin.adsPage.positions as Record<string, string>)[ad.position] || ad.position}</span>
                    <span>{t.admin.adsPage.order} {ad.sort_order}</span>
                  </div>
                  {ad.link_url && <div className="text-[10px] text-gold truncate mt-0.5">{ad.link_url}</div>}
                </div>
                <div className="flex flex-col gap-1">
                  <button onClick={() => startEdit(ad)}
                    className="rounded bg-cream px-2 py-1 text-[10px] text-gold hover:bg-gold hover:text-white transition-colors">
                    {t.admin.actions.edit}
                  </button>
                  <button onClick={() => handleDelete(ad.id)}
                    className="rounded bg-red-50 px-2 py-1 text-[10px] text-alert hover:bg-alert hover:text-white transition-colors">
                    {t.admin.actions.delete}
                  </button>
                </div>
              </div>
            </div>
          ))}
          {filtered.length === 0 && <p className="text-center text-xs text-gray-400 py-8">{t.admin.adsPage.noResults}</p>}
        </div>
      )}
    </AdminShell>
  );
}
