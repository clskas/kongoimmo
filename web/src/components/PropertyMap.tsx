"use client";

import dynamic from "next/dynamic";
import type { Property } from "@/lib/types";
import type L from "leaflet";

const PropertyMapInner = dynamic(
  () => import("./PropertyMapInner").then((m) => m.PropertyMapInner),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[200px] items-center justify-center rounded-[11px] bg-cream text-[10px] text-gray-500">
        Chargement de la carte…
      </div>
    ),
  }
);

type Props = {
  properties: Property[];
  onBoundsChange?: (bounds: L.LatLngBounds) => void;
};

export function PropertyMap(props: Props) {
  return (
    <div className="h-[220px] w-full overflow-hidden rounded-[11px] border border-sand md:h-[280px]">
      <PropertyMapInner {...props} />
    </div>
  );
}
