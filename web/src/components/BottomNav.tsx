"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconBuilding,
  IconHeart,
  IconHome,
  IconLock,
  IconMail,
  IconSearch,
  IconUser,
} from "@tabler/icons-react";
import { useAuth } from "@/contexts/AuthContext";
import type { AppRole } from "./RequireRole";

type Tab = {
  href: string;
  label: string;
  Icon: typeof IconHome;
  roles?: AppRole[];
};

const baseTabs: Tab[] = [
  { href: "/home", label: "Accueil", Icon: IconHome },
  { href: "/search", label: "Recherche", Icon: IconSearch },
  { href: "/messagerie", label: "Messages", Icon: IconMail },
  { href: "/escrow", label: "Paiement", Icon: IconLock },
  { href: "/gestion", label: "Gestion", Icon: IconBuilding, roles: ["owner", "agency", "admin"] },
  { href: "/favoris", label: "Favoris", Icon: IconHeart, roles: ["seeker"] },
  { href: "/profil", label: "Profil", Icon: IconUser },
];

export function BottomNav() {
  const pathname = usePathname();
  const { user, isAuthenticated } = useAuth();
  const role = (isAuthenticated ? user?.role : "seeker") as AppRole;

  const tabs = baseTabs.filter((tab) => {
    if (!tab.roles) return true;
    if (!isAuthenticated) return tab.href === "/favoris";
    return tab.roles.includes(role);
  }).slice(0, 6);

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
