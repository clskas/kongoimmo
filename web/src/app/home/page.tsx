import Link from "next/link";
import { AdBanner } from "@/components/AdBanner";
import { AppShell } from "@/components/AppShell";
import { HomeShortcuts } from "@/components/HomeShortcuts";
import { PropertyCard } from "@/components/PropertyCard";
import { getProperties } from "@/lib/api";
import type { Property } from "@/lib/types";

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
      <HomeShortcuts />
      <AdBanner position="home_banner" className="mb-2.5" />
      <AdBanner position="home_featured" className="mb-2.5" />
      <div className="section-label mb-2">Biens en vedette</div>
      {featured.length > 0 ? (
        featured.map((p) => <PropertyCard key={p.id} property={p} />)
      ) : (
        <p className="text-xs text-gray-500">
          Aucun bien à afficher pour le moment. Revenez bientôt ou{" "}
          <Link href="/search" className="text-gold underline">
            lancez une recherche
          </Link>
          .
        </p>
      )}
    </AppShell>
  );
}
