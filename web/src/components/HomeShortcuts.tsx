"use client";

import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import type { AppRole } from "@/components/RequireRole";

type Shortcut = { href: string; emoji: string; label: string; color: string; roles?: AppRole[] };

const ALL: Shortcut[] = [
  { href: "/search", emoji: "🔍", label: "Chercher un bien", color: "#D47A00" },
  { href: "/publier", emoji: "➕", label: "Publier annonce", color: "#1A7A3C", roles: ["owner", "agency", "admin"] },
  { href: "/gestion", emoji: "📋", label: "Mes biens", color: "#155FA5", roles: ["owner", "agency", "admin"] },
  { href: "/agence", emoji: "🏛", label: "Espace agence", color: "#6B3FA0", roles: ["agency", "admin"] },
  { href: "/trust", emoji: "🛡", label: "Vérifier un bien", color: "#155FA5" },
  { href: "/escrow", emoji: "🔒", label: "Paiement sécurisé", color: "#8B5000" },
  { href: "/tarifs", emoji: "💳", label: "Tarifs & abonnements", color: "#0D7377" },
  { href: "/admin", emoji: "⚙", label: "Administration", color: "#B00020", roles: ["admin"] },
];

export function HomeShortcuts() {
  const { user, isAuthenticated } = useAuth();
  const role = (user?.role || "seeker") as AppRole;

  const shortcuts = ALL.filter((s) => {
    if (!s.roles) return true;
    if (!isAuthenticated) return false;
    return s.roles.includes(role);
  }).slice(0, 4);

  return (
    <div className="mb-2.5 grid grid-cols-2 gap-2">
      {shortcuts.map((s) => (
        <Link
          key={s.href}
          href={s.href}
          className="rounded-[11px] border border-sand bg-white p-2.5 text-left transition-shadow hover:shadow-md"
        >
          <div className="mb-1 text-xl">{s.emoji}</div>
          <div className="text-[10px] font-semibold leading-tight" style={{ color: s.color }}>
            {s.label}
          </div>
        </Link>
      ))}
    </div>
  );
}
