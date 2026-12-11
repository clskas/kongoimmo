"use client";
import { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { SkeletonTable } from "@/components/Skeleton";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/i18n/context";
import { deleteAdminReview, getAdminReviews, type AdminReview } from "@/lib/api";

export default function AdminReviewsPage() {
  const { t } = useI18n();
  const { token, user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [rows, setRows] = useState<AdminReview[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!token) return;
    try { setRows(await getAdminReviews(token)); } catch (e) {
      toast(e instanceof Error ? e.message : "Erreur", "error");
    }
    setLoading(false);
  };

  useEffect(() => { load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const remove = async (id: string) => {
    if (!token || !confirm("Supprimer cet avis ? La note de l'utilisateur sera recalculée.")) return;
    try { await deleteAdminReview(token, id); toast("Avis supprimé"); await load(); } catch (e) {
      toast(e instanceof Error ? e.message : "Erreur", "error");
    }
  };

  if (!isAuthenticated || user?.role !== "admin") {
    return <AdminShell title={t.admin.accessDenied}><p className="text-sm text-red-500">{t.admin.accessReservedShort}</p></AdminShell>;
  }

  return (
    <AdminShell title={t.admin.reviews}>
      {loading ? <SkeletonTable rows={6} cols={6} /> : (
        <div className="rounded-lg border bg-white shadow-sm overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cream text-[10px] text-gray-600">
              <tr>
                <th className="px-3 py-2 font-semibold">Date</th>
                <th className="px-3 py-2 font-semibold">Auteur</th>
                <th className="px-3 py-2 font-semibold">Concerné</th>
                <th className="px-3 py-2 font-semibold">Note</th>
                <th className="px-3 py-2 font-semibold">Commentaire</th>
                <th className="px-3 py-2 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-sand/50 hover:bg-gray-50 align-top">
                  <td className="px-3 py-2 text-gray-500">{new Date(r.created_at).toLocaleDateString("fr-FR")}</td>
                  <td className="px-3 py-2">{r.reviewer_name || r.reviewer_phone}</td>
                  <td className="px-3 py-2">
                    {r.reviewee_name || "—"}
                    {r.property_title && <div className="text-[10px] text-gray-400">{r.property_title}</div>}
                  </td>
                  <td className="px-3 py-2">{"⭐".repeat(r.rating)}</td>
                  <td className="px-3 py-2 max-w-xs whitespace-pre-wrap">{r.comment || "—"}</td>
                  <td className="px-3 py-2">
                    <button onClick={() => remove(r.id)}
                      className="rounded bg-red-50 px-2 py-1 text-[9px] text-red-600 hover:bg-red-600 hover:text-white transition-colors">
                      {t.admin.actions.delete}
                    </button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={6} className="px-3 py-6 text-center text-gray-400">Aucun avis</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
}
