import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { FavoriteButton } from "@/components/FavoriteButton";
import { getExchangeRate, getProperty } from "@/lib/api";
import { badgeLabel, badgeVariant, formatCdf, formatUsd } from "@/lib/format";

type Props = { params: { id: string } };

export default async function PropertyDetailPage({ params }: Props) {
  let property = null;
  let rate = 2800;
  try {
    const [prop, exchange] = await Promise.all([
      getProperty(params.id),
      getExchangeRate(),
    ]);
    property = prop;
    rate = exchange.rate;
  } catch {
    return (
      <AppShell title="Bien introuvable" showNav={false}>
        <p className="text-sm text-gray-500">Ce bien n&apos;existe pas ou l&apos;API est indisponible.</p>
        <Link href="/search" className="mt-4 block text-gold underline">
          Retour à la recherche
        </Link>
      </AppShell>
    );
  }

  const cdf = property.priceCdf ?? property.priceUsd * rate;

  return (
    <AppShell subtitle="Détail du bien" title={property.title} showNav={false}>
      <div className="mb-2.5 flex h-[105px] items-center justify-center rounded-card bg-gradient-to-br from-cream to-[#FDDFA0] text-5xl">
        {property.emoji}
      </div>
      <div className="mb-1 flex items-start justify-between gap-2">
        <div>
          <div className="text-sm font-bold text-ink">{property.title}</div>
          <div className="text-[10px] text-gray-500">
            📍 {property.addressDetail || property.commune}, {property.commune}
          </div>
        </div>
        <Badge variant={badgeVariant(property.verificationBadge)}>
          {badgeLabel(property.verificationBadge)}
        </Badge>
      </div>
      <div className="mb-1 text-lg font-bold text-gold">
        {formatUsd(property.priceUsd)}{" "}
        {property.listingType === "rent" && (
          <span className="text-[10px] font-normal text-gray-400">
            / mois · ≈ {formatCdf(cdf)}
          </span>
        )}
      </div>
      <div className="mb-2.5 flex flex-wrap gap-1">
        {property.bedrooms > 0 && (
          <Badge variant="neutral" className="text-[8px]">
            {property.bedrooms} chambres
          </Badge>
        )}
        {property.bathrooms > 0 && (
          <Badge variant="neutral" className="text-[8px]">
            {property.bathrooms} salles de bain
          </Badge>
        )}
        {property.areaSqm && (
          <Badge variant="neutral" className="text-[8px]">
            {property.areaSqm}m²
          </Badge>
        )}
        {property.amenities?.map((a) => (
          <Badge key={a} variant="neutral" className="text-[8px]">
            {a}
          </Badge>
        ))}
      </div>
      {property.owner && (
        <div className="mb-2 rounded-card border border-sand p-3">
          <div className="section-label mb-2">Propriétaire</div>
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cream text-sm font-bold text-gold">
              {property.owner.initials}
            </div>
            <div className="flex-1">
              <div className="text-[11px] font-semibold">{property.owner.name}</div>
              <div className="text-[9px] text-gray-500">
                Propriétaire vérifié · {property.owner.rating} ⭐
              </div>
            </div>
            <Badge variant="success" className="text-[8px]">
              ✓ Vérifié
            </Badge>
          </div>
        </div>
      )}
      <Link href="/escrow">
        <Button>🔒 Payer le loyer en sécurité</Button>
      </Link>
      <FavoriteButton propertyId={property.id} />
      <Button variant="secondary" className="mt-1.5">
        💬 Contacter le propriétaire
      </Button>
      <Link href="/search" className="mt-4 block text-center text-[10px] text-gold">
        ← Retour
      </Link>
    </AppShell>
  );
}
