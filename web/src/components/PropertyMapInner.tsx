"use client";

import { useMemo } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMapEvents } from "react-leaflet";
import L from "leaflet";
import type { Property } from "@/lib/types";
import { formatUsd } from "@/lib/format";
import "leaflet/dist/leaflet.css";

const KINSHASA_CENTER: [number, number] = [-4.3044, -4.3217];

const TYPE_COLORS: Record<string, string> = {
  villa: "#1A7A3C",
  apartment: "#155FA5",
  house: "#D47A00",
  office: "#8B5000",
};

function markerIcon(propertyType: string) {
  const color = TYPE_COLORS[propertyType] ?? "#CC2A1A";
  return L.divIcon({
    className: "",
    html: `<div style="background:${color};width:14px;height:14px;border-radius:50%;border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,.35)"></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
}

type BoundsHandlerProps = {
  onBoundsChange?: (bounds: L.LatLngBounds) => void;
};

function BoundsHandler({ onBoundsChange }: BoundsHandlerProps) {
  useMapEvents({
    moveend: (e) => onBoundsChange?.(e.target.getBounds()),
    zoomend: (e) => onBoundsChange?.(e.target.getBounds()),
  });
  return null;
}

type Props = {
  properties: Property[];
  onBoundsChange?: (bounds: L.LatLngBounds) => void;
};

export function PropertyMapInner({ properties, onBoundsChange }: Props) {
  const markers = useMemo(
    () => properties.filter((p) => p.lat != null && p.lng != null),
    [properties]
  );

  return (
    <MapContainer
      center={KINSHASA_CENTER}
      zoom={12}
      className="h-full w-full rounded-[11px]"
      scrollWheelZoom
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <BoundsHandler onBoundsChange={onBoundsChange} />
      {markers.map((p) => (
        <Marker
          key={p.id}
          position={[p.lat!, p.lng!]}
          icon={markerIcon(p.propertyType)}
        >
          <Popup>
            <div className="min-w-[140px] text-[11px]">
              <div className="mb-1 text-lg">{p.emoji}</div>
              <div className="font-semibold">{p.title}</div>
              <div className="text-gold">{formatUsd(p.priceUsd)}</div>
              <div className="text-gray-500">📍 {p.commune}</div>
              <a
                href={`/properties/${p.id}`}
                className="mt-1 inline-block text-info underline"
              >
                Voir le détail →
              </a>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
