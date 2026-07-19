"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { useAuth } from "@/contexts/AuthContext";
import { getContracts } from "@/lib/api";
import { formatUsd } from "@/lib/format";
import { statusLabel } from "@/lib/labels";
import type { RentalContract } from "@/lib/types";

export default function ContratsPage() {
  const { token, isAuthenticated } = useAuth();
  const [contracts, setContracts] = useState<RentalContract[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) { setLoading(false); return; }
    getContracts(token)
      .then(setContracts)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token]);

  const statusVariant = (s: string) => {
    if (s === "active") return "success";
    if (s === "pending") return "warning";
    if (s === "terminated") return "danger";
    return "neutral";
  };

  const paymentVariant = (s: string) => {
    if (s === "paid") return "success";
    if (s === "late") return "danger";
    return "warning";
  };

  if (!isAuthenticated) {
    return (
      <AppShell title="Contrats">
        <p className="text-sm text-gray-500">Connectez-vous pour voir vos contrats.</p>
        <Link href="/login?redirect=/contrats"><Button>Se connecter</Button></Link>
      </AppShell>
    );
  }

  return (
    <AppShell title="Contrats de location">
      {loading ? (
        <p className="text-sm text-gray-400">Chargement...</p>
      ) : contracts.length === 0 ? (
        <p className="text-sm text-gray-500">Aucun contrat pour le moment.</p>
      ) : (
        <div className="space-y-2">
          {contracts.map((c) => (
            <Link key={c.id} href={`/contrats/${c.id}`} className="block rounded-card border border-sand p-3 transition-colors hover:border-gold/30">
              <div className="flex items-center justify-between mb-1">
                <div className="text-xs font-semibold">{c.title || "Bien"}</div>
                <div className="flex items-center gap-1">
                  <Badge variant={statusVariant(c.status)} className="text-[8px]">{statusLabel(c.status)}</Badge>
                  {c.document_url && <span className="text-[10px]">📄</span>}
                </div>
              </div>
              <div className="text-[10px] text-gray-500">
                Locataire: {c.tenant_name || c.tenant_id?.slice(0, 8)}
              </div>
              <div className="text-[10px] text-gray-500">
                Loyer: {formatUsd(parseFloat(c.monthly_rent_usd))}
              </div>
              <div className="flex items-center justify-between mt-1">
                <div className="text-[10px] text-gray-500">
                  {new Date(c.start_date).toLocaleDateString()} — {c.end_date ? new Date(c.end_date).toLocaleDateString() : "Indéfini"}
                </div>
                <Badge variant={paymentVariant(c.payment_status)} className="text-[8px]">
                  {statusLabel(c.payment_status)}
                </Badge>
              </div>
            </Link>
          ))}
        </div>
      )}
    </AppShell>
  );
}
