"use client";
import { useState, useEffect, useCallback } from "react";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/i18n/context";
import { getDocuments, createDocument, deleteDocument } from "@/lib/api";
import type { AppDocument } from "@/lib/types";

export default function DocumentsPage() {
  const { token, isAuthenticated } = useAuth();
  const { t } = useI18n();
  const [docs, setDocs] = useState<AppDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", docType: "other", fileUrl: "", notes: "" });

  const load = useCallback(async () => {
    if (!token) return;
    try { setDocs(await getDocuments(token)); } catch {}
    setLoading(false);
  }, [token]);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async () => {
    if (!token || !form.title || !form.fileUrl) return;
    try { await createDocument(token, form); setShowForm(false); setForm({ title: "", docType: "other", fileUrl: "", notes: "" }); await load(); } catch { alert("Erreur"); }
  };

  const handleDelete = async (id: string) => {
    if (!token || !confirm(t.common.delete + " ?")) return;
    try { await deleteDocument(token, id); await load(); } catch { alert("Erreur"); }
  };

  const docTypeLabel = (dt: string) => (t.document.type as Record<string, string>)[dt] || dt;

  if (!isAuthenticated) {
    return <AppShell title={t.document.title}><p className="text-xs text-gray-500">{t.common.login} pour accéder.</p></AppShell>;
  }

  return (
    <AppShell title={t.document.title}>
      <div className="mb-3">
        <Button onClick={() => setShowForm(!showForm)}>{t.document.upload}</Button>
      </div>

      {showForm && (
        <div className="rounded-card border border-gold bg-cream p-3 mb-3 space-y-2">
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Titre *"
            className="w-full rounded-card border border-sand px-3 py-2 text-xs outline-none" />
          <input value={form.fileUrl} onChange={(e) => setForm({ ...form, fileUrl: e.target.value })} placeholder="URL du fichier *"
            className="w-full rounded-card border border-sand px-3 py-2 text-xs outline-none" />
          <select value={form.docType} onChange={(e) => setForm({ ...form, docType: e.target.value })}
            className="w-full rounded-card border border-sand px-3 py-2 text-xs outline-none">
            {Object.entries(t.document.type as Record<string, string>).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Notes"
            className="w-full rounded-card border border-sand px-3 py-2 text-xs outline-none" />
          <div className="flex gap-2">
            <Button onClick={handleCreate}>{t.common.save}</Button>
            <Button variant="secondary" onClick={() => setShowForm(false)}>{t.common.cancel}</Button>
          </div>
        </div>
      )}

      {loading ? <p className="text-xs text-gray-400">{t.common.loading}</p> : (
        <div className="space-y-2">
          {docs.map((d) => (
            <div key={d.id} className="rounded-card border border-sand p-3">
              <div className="flex justify-between items-start">
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold truncate">{d.title}</div>
                  <div className="text-[9px] text-gray-500"><Badge variant="neutral" className="text-[8px]">{docTypeLabel(d.doc_type)}</Badge></div>
                  {d.property_title && <div className="text-[9px] text-gray-400">{d.property_title}</div>}
                  {d.notes && <div className="text-[9px] text-gray-400 mt-1">{d.notes}</div>}
                </div>
                <button onClick={() => handleDelete(d.id)} className="text-[10px] text-red-500 ml-2">🗑</button>
              </div>
            </div>
          ))}
          {docs.length === 0 && <p className="text-xs text-gray-500">{t.document.noDocuments}</p>}
        </div>
      )}
    </AppShell>
  );
}
