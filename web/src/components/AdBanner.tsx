"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getAdvertisements } from "@/lib/api";
import type { Advertisement } from "@/lib/types";

type Props = { position: string; className?: string };

export function AdBanner({ position, className = "" }: Props) {
  const [ads, setAds] = useState<Advertisement[]>([]);

  useEffect(() => {
    getAdvertisements(position).then(setAds).catch(() => {});
  }, [position]);

  if (ads.length === 0) return null;

  return (
    <div className={`space-y-2 ${className}`}>
      {ads.map((ad) => (
        <Link key={ad.id} href={ad.link_url || "#"} target={ad.link_url ? "_blank" : undefined}>
          <div className="rounded-card overflow-hidden border border-sand bg-white">
            <img src={ad.image_url} alt={ad.title} className="w-full h-20 object-cover" />
            <div className="px-2 py-1">
              <div className="text-[9px] font-semibold">{ad.title}</div>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}

export function AdSidebar({ position, className = "" }: Props) {
  const [ads, setAds] = useState<Advertisement[]>([]);

  useEffect(() => {
    getAdvertisements(position).then(setAds).catch(() => {});
  }, [position]);

  if (ads.length === 0) return null;

  return (
    <div className={`space-y-1 ${className}`}>
      {ads.map((ad) => (
        <Link key={ad.id} href={ad.link_url || "#"} target={ad.link_url ? "_blank" : undefined}>
          <div className="rounded-card overflow-hidden border border-sand bg-white flex items-center gap-2 p-1.5">
            <img src={ad.image_url} alt={ad.title} className="w-10 h-10 rounded object-cover shrink-0" />
            <div className="text-[8px] font-semibold leading-tight">{ad.title}</div>
          </div>
        </Link>
      ))}
    </div>
  );
}
