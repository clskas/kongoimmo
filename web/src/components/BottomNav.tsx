"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconChartBar,
  IconHome,
  IconLock,
  IconSearch,
  IconShieldCheck,
} from "@tabler/icons-react";

const tabs = [
  { href: "/home", label: "Accueil", Icon: IconHome },
  { href: "/search", label: "Recherche", Icon: IconSearch },
  { href: "/trust", label: "Confiance", Icon: IconShieldCheck },
  { href: "/escrow", label: "Paiement", Icon: IconLock },
  { href: "/gestion", label: "Gestion", Icon: IconChartBar },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="flex shrink-0 border-t border-sand bg-white py-1">
      {tabs.map((tab) => {
        const active = pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`flex flex-1 flex-col items-center gap-0.5 py-0.5 text-[9px] ${
              active ? "font-semibold text-gold" : "text-gray-400"
            }`}
          >
            <tab.Icon size={16} stroke={1.75} />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
