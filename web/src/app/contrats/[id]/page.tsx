"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/Badge";
import { RequireAuth } from "@/components/RequireAuth";
import { useAuth } from "@/contexts/AuthContext";
import { formatUsd } from "@/lib/format";
import { statusLabel } from "@/lib/labels";

type ContractDetail = {
  id: string;
  property_title: string;
  commune: string;
  emoji: string;
  owner_name: string;
  owner_phone: string;
  tenant_name: string;
  tenant_phone: string;
  monthly_rent_usd: string;
  start_date: string;
  end_date: string | null;
  status: string;
  payment_status: string;
  document_url: string | null;
  owner_signed: boolean;
  tenant_signed: boolean;
  signed_at: string | null;
  terms: string | null;
  created_at: string;
};

function ContractDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { token } = useAuth();
  const [contract, setContract] = useState<ContractDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const api = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

  useEffect(() => {
    if (!token || !id) return;
    fetch(`${api}/rental-contracts/${id}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(setContract)
      .catch(() => setError("Contrat introuvable"))
      .finally(() => setLoading(false));
  }, [token, id]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const r = await fetch(`${api}/rental-contracts/${id}/document`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      if (!r.ok) throw new Error();
      const updated = await r.json();
      setContract(prev => prev ? { ...prev, document_url: updated.document_url } : prev);
    } catch { alert("Erreur lors de l'upload"); }
    setUploading(false);
  };

  const statusVariant = (s: string) => {
    if (s === "active") return "success";
    if (s === "pending") return "warning";
    if (s === "terminated") return "danger";
    return "neutral";
  };

  if (loading) return <AppShell title="Contrat"><div className="animate-pulse space-y-3 p-4"><div className="h-4 w-3/4 rounded bg-gray-200" /><div className="h-3 w-1/2 rounded bg-gray-100" /><div className="h-20 rounded bg-gray-50" /></div></AppShell>;
  if (error || !contract) return <AppShell title="Contrat"><div className="p-4 text-center text-sm text-gray-500">{error || "Introuvable"}<br /><Link href="/contrats" className="mt-2 inline-block text-gold">← Retour</Link></div></AppShell>;

  return (
    <AppShell title="Contrat de location">
      <div className="space-y-3">
        <div className="rounded-card border border-sand bg-white p-3">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-2xl">{contract.emoji}</span>
              <div>
                <div className="text-xs font-semibold">{contract.property_title}</div>
                <div className="text-[9px] text-gray-500">📍 {contract.commune}</div>
              </div>
            </div>
            <Badge variant={statusVariant(contract.status)} className="text-[8px]">{statusLabel(contract.status)}</Badge>
          </div>
        </div>

        <div className="rounded-card border border-sand bg-white p-3">
          <div className="mb-2 text-[9px] font-semibold uppercase tracking-wider text-gray-400">Parties</div>
          <div className="space-y-2 text-[11px]">
            <div className="flex justify-between"><span className="text-gray-500">Propriétaire</span><span className="font-medium">{contract.owner_name} ({contract.owner_phone})</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Locataire</span><span className="font-medium">{contract.tenant_name} ({contract.tenant_phone})</span></div>
          </div>
        </div>

        <div className="rounded-card border border-sand bg-white p-3">
          <div className="mb-2 text-[9px] font-semibold uppercase tracking-wider text-gray-400">Détails</div>
          <div className="space-y-2 text-[11px]">
            <div className="flex justify-between"><span className="text-gray-500">Loyer</span><span className="font-bold text-gold">{formatUsd(parseFloat(contract.monthly_rent_usd))}/mois</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Début</span><span>{new Date(contract.start_date).toLocaleDateString("fr-FR")}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Fin</span><span>{contract.end_date ? new Date(contract.end_date).toLocaleDateString("fr-FR") : "Indéterminée"}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Paiement</span><Badge variant={contract.payment_status === "paid" ? "success" : "warning"} className="text-[8px]">{statusLabel(contract.payment_status)}</Badge></div>
          </div>
        </div>

        <div className="rounded-card border border-sand bg-white p-3">
          <div className="mb-2 text-[9px] font-semibold uppercase tracking-wider text-gray-400">Document du contrat</div>
          {contract.document_url ? (
            <div className="space-y-2">
              <a href={`${api}${contract.document_url}`} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-lg border border-sand bg-cream/50 p-2 text-[11px] text-gold hover:bg-cream transition-colors">
                📄 Voir le document signé
              </a>
            </div>
          ) : (
            <div>
              <p className="mb-2 text-[10px] text-gray-500">Aucun document uploadé.</p>
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-gold px-3 py-1.5 text-[10px] font-semibold text-white hover:bg-gold/90 transition-colors">
                {uploading ? "Upload..." : "📄 Uploader le contrat"}
                <input type="file" accept=".pdf,.doc,.docx,.jpg,.png" onChange={handleUpload} className="hidden" disabled={uploading} />
              </label>
            </div>
          )}
        </div>

        <Link href="/contrats" className="block text-center text-[10px] text-gold hover:underline">← Tous les contrats</Link>
      </div>
    </AppShell>
  );
}

export default function Page() {
  return <RequireAuth><ContractDetailPage /></RequireAuth>;
}
