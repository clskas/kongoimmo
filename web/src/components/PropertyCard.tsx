"use client";

import Link from "next/link";
import type { Property } from "@/lib/types";
import { badgeLabel, badgeVariant, formatDualPrice, listingLabel } from "@/lib/format";
import { useExchangeRate } from "@/contexts/ExchangeRateContext";
import { Badge } from "./Badge";
import { CompareToggle } from "./CompareToggle";

type Props = {
  property: Property;
  compact?: boolean;
  showCompare?: boolean;
};

export function PropertyCard({ property, compact }: Props) {
  const badge = badgeVariant(property.verificationBadge);
  const { rate } = useExchangeRate();
  const dual = formatDualPrice(property.priceUsd, {
    rate,
    priceCdf: property.priceCdf,
    perMonth: property.listingType === "rent",
  });

  if (compact) {
    return (
      <Link
        href={`/properties/${property.id}`}
        className="flex min-w-0 overflow-hidden rounded-[11px] border border-sand bg-white transition-shadow hover:shadow-md hover:shadow-gold/15"
      >
        <div className="flex h-[78px] w-[78px] shrink-0 items-center justify-center bg-cream text-3xl">
          {property.emoji}
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center p-2">
          <div className="truncate text-[10px] font-semibold text-ink">{property.title}</div>
          <div className="truncate text-[13px] font-bold text-gold">{dual.primary}</div>
          <div className="truncate text-[9px] text-gray-500">{dual.secondary}</div>
          <div className="mt-1 flex min-w-0 flex-wrap items-center gap-1">
            <Badge variant={badge} className="max-w-full truncate text-[7px]">
              {badgeLabel(property.verificationBadge)}
            </Badge>
            <span className="truncate text-[8px] text-gray-500">📍 {property.commune}</span>
            <CompareToggle propertyId={property.id} />
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={`/properties/${property.id}`}
      className="mb-2 block min-w-0 overflow-hidden rounded-[11px] border border-sand bg-white transition-shadow hover:shadow-md hover:shadow-gold/15"
    >
      <div className="flex h-[82px] items-center justify-center bg-cream text-4xl">
        {property.emoji}
      </div>
      <div className="p-2.5">
        <div className="mb-1 flex min-w-0 items-start justify-between gap-2">
          <div className="min-w-0 flex-1 truncate text-[11px] font-semibold text-ink">
            {property.title}
          </div>
          <Badge variant={property.listingType === "rent" ? "success" : "info"} className="shrink-0 text-[8px]">
            {listingLabel(property.listingType)}
          </Badge>
        </div>
        <div className="mb-0.5 truncate text-sm font-bold text-gold">{dual.primary}</div>
        <div className="mb-1 truncate text-[10px] text-gray-500">{dual.secondary}</div>
        <div className="flex min-w-0 items-center justify-between gap-1">
          <span className="min-w-0 truncate text-[9px] text-gray-500">📍 {property.commune}</span>
          <div className="flex shrink-0 items-center gap-1">
            <Badge variant={badge} className="max-w-[9rem] truncate text-[8px]">
              {badgeLabel(property.verificationBadge)}
            </Badge>
            <CompareToggle propertyId={property.id} />
          </div>
        </div>
      </div>
    </Link>
  );
}
