"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/i18n/context";
import { ToastProvider } from "@/components/Toast";

const navItems = [
  { href: "/admin", key: "dashboard", emoji: "📊" },
  { href: "/admin/utilisateurs", key: "users", emoji: "👥" },
  { href: "/admin/biens", key: "properties", emoji: "🏠" },
  { href: "/admin/verifications", key: "verifications", emoji: "🛂" },
  { href: "/admin/signalements", key: "reports", emoji: "🚩" },
  { href: "/admin/publicites", key: "advertisements", emoji: "📢" },
  { href: "/admin/contrats", key: "contracts", emoji: "📝" },
  { href: "/admin/abonnements", key: "subscriptions", emoji: "💳" },
  { href: "/admin/transactions", key: "transactions", emoji: "💰" },
  { href: "/admin/avis", key: "reviews", emoji: "⭐" },
  { href: "/admin/journal", key: "auditLog", emoji: "🧾" },
];

type Props = {
  title: string;
  children: ReactNode;
};

export function AdminShell({ title, children }: Props) {
  const path = usePathname();
  const { t } = useI18n();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  const sidebar = (
    <aside className={`fixed left-0 top-0 z-40 flex h-full w-56 flex-col bg-earth text-white shadow-lg transition-transform ${
      open ? "translate-x-0" : "-translate-x-full"
    } md:translate-x-0`}>
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-4">
        <span className="text-lg">🏡</span>
        <div>
          <div className="text-sm font-bold">KongoImmo</div>
          <div className="text-[9px] text-white/60">{t.admin.administration}</div>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto py-2">
        {navItems.map((item) => {
          const active = path === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-2.5 px-4 py-2.5 text-xs transition-colors hover:bg-white/10 ${
                active ? "bg-gold/20 border-r-2 border-gold font-semibold" : ""
              }`}
            >
              <span>{item.emoji}</span>
              <span>{t.admin[item.key]}</span>
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-white/10 px-4 py-3 space-y-1">
        {user && (
          <div className="text-[10px] text-white/80 truncate">{user.phone || user.email}</div>
        )}
        <Link href="/" className="flex items-center gap-2 text-[10px] text-white/60 hover:text-white">
          <span>←</span>
          <span>{t.admin.backToSite}</span>
        </Link>
      </div>
    </aside>
  );

  return (
    <ToastProvider>
    <div className="flex min-h-screen bg-gray-50">
      {open && (
        <div className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={() => setOpen(false)} />
      )}
      {sidebar}
      <div className="flex-1 md:ml-56">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b bg-white px-4 py-3 shadow-sm md:px-6">
          <div className="flex items-center gap-3">
            <button onClick={() => setOpen(!open)} className="md:hidden text-earth text-lg">☰</button>
            <h1 className="text-base font-bold text-earth">{title}</h1>
          </div>
        </header>
        <main className="p-4 md:p-6">{children}</main>
      </div>
    </div>
    </ToastProvider>
  );
}
