"use client";
import Link from "next/link";
import { LanguageSelector } from "./LanguageSelector";
import { Logo } from "./Logo";
import { useAuth } from "@/contexts/AuthContext";
import { NotificationBell } from "./NotificationBell";

type Props = {
  subtitle?: string;
  title?: string;
};

export function TopBar({ subtitle, title }: Props) {
  const { user, isAuthenticated } = useAuth();

  return (
    <div className="shrink-0 bg-earth px-3.5 pb-3 pt-2.5 text-white">
      <div className="flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-lg bg-white/15">
          <Logo size={24} />
        </div>
        <div>
          <div className="text-[13px] font-semibold">KongoImmo</div>
          {subtitle && <div className="text-[9px] opacity-65">{subtitle}</div>}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <LanguageSelector />
          <NotificationBell />
          {isAuthenticated && (user?.role === "owner" || user?.role === "agency") && (
            <Link href="/gestion" className="text-[9px] text-gold hover:text-white transition-colors">
              Gestion
            </Link>
          )}
          {isAuthenticated && user?.role === "agency" && (
            <Link href="/agence" className="text-[9px] text-gold hover:text-white transition-colors">
              Agence
            </Link>
          )}
          {isAuthenticated && user?.role === "admin" && (
            <Link href="/admin" className="text-[9px] text-gold hover:text-white transition-colors">
              Admin
            </Link>
          )}
          <Link href="/tarifs" className="text-[9px] opacity-80 hover:text-gold transition-colors">
            Tarifs
          </Link>
        </div>
      </div>
      {title && <div className="mt-1 text-xs font-medium opacity-85">{title}</div>}
    </div>
  );
}
