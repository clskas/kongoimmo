import Link from "next/link";
import type { Property } from "@/lib/types";
import { badgeLabel, badgeVariant, formatUsd, listingLabel } from "@/lib/format";
import { Badge } from "./Badge";
import { CompareToggle } from "./CompareToggle";

type Props = {
  property: Property;
  compact?: boolean;
  showCompare?: boolean;
};

export function PropertyCard({ property, compact }: Props) {
  const badge = badgeVariant(property.verificationBadge);

  if (compact) {
    return (
      <Link
        href={`/properties/${property.id}`}
        className="flex overflow-hidden rounded-[11px] border border-sand bg-white transition-shadow hover:shadow-md hover:shadow-gold/15"
      >
        <div className="flex h-[78px] w-[78px] shrink-0 items-center justify-center bg-cream text-3xl">
          {property.emoji}
        </div>
        <div className="flex flex-1 flex-col justify-center p-2">
          <div className="text-[10px] font-semibold text-ink">{property.title}</div>
          <div className="text-[13px] font-bold text-gold">{formatUsd(property.priceUsd)}</div>
          <div className="mt-1 flex flex-wrap items-center gap-1">
            <Badge variant={badge} className="text-[7px]">
              {badgeLabel(property.verificationBadge)}
            </Badge>
            <span className="text-[8px] text-gray-500">📍 {property.commune}</span>
            <CompareToggle propertyId={property.id} />
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={`/properties/${property.id}`}
      className="mb-2 block overflow-hidden rounded-[11px] border border-sand bg-white transition-shadow hover:shadow-md hover:shadow-gold/15"
    >
      <div className="flex h-[82px] items-center justify-center bg-cream text-4xl">
        {property.emoji}
      </div>
      <div className="p-2.5">
        <div className="mb-1 flex items-start justify-between gap-2">
          <div className="text-[11px] font-semibold text-ink">{property.title}</div>
          <Badge variant={property.listingType === "rent" ? "success" : "info"} className="text-[8px]">
            {listingLabel(property.listingType)}
          </Badge>
        </div>
        <div className="mb-1 text-sm font-bold text-gold">
          {formatUsd(property.priceUsd)}
          {property.listingType === "rent" && (
            <span className="text-[9px] font-normal text-gray-400">/mois</span>
          )}
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[9px] text-gray-500">📍 {property.commune}</span>
          <div className="flex items-center gap-1">
            <Badge variant={badge} className="text-[8px]">
              {badgeLabel(property.verificationBadge)}
            </Badge>
            <CompareToggle propertyId={property.id} />
          </div>
        </div>
      </div>
    </Link>
  );
}
