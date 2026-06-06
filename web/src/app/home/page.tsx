import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { PropertyCard } from "@/components/PropertyCard";
import { getProperties } from "@/lib/api";
import type { Property } from "@/lib/types";

const shortcuts = [
  { href: "/search", emoji: "🔍", label: "Chercher un bien", color: "#D47A00" },
  { href: "/home", emoji: "➕", label: "Publier annonce", color: "#1A7A3C" },
  { href: "/trust", emoji: "🛡", label: "Vérifier un bien", color: "#155FA5" },
  { href: "/escrow", emoji: "🔒", label: "Paiement sécurisé", color: "#8B5000" },
];

export default async function HomePage() {
  let properties: Property[] = [];
  try {
    properties = await getProperties();
  } catch {
    properties = [];
  }

  const featured = properties.slice(0, 2);

  return (
    <AppShell subtitle="Kinshasa, RDC" title="Bienvenue 👋">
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
      <div className="section-label mb-2">Biens en vedette</div>
      {featured.length > 0 ? (
        featured.map((p) => <PropertyCard key={p.id} property={p} />)
      ) : (
        <p className="text-xs text-gray-500">
          Lancez l&apos;API et PostgreSQL pour afficher les biens.
        </p>
      )}
    </AppShell>
  );
}
