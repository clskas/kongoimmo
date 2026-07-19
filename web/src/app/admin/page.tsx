"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, ComposedChart, Line } from "recharts";
import { AdminShell } from "@/components/AdminShell";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/i18n/context";
import { getAdminStats, getAdminRevenue, getAdminMonthlyStats } from "@/lib/api";
import type { AdminStats, AdminRevenue, MonthlyPropertyStat } from "@/lib/types";

type KpiCard = { label: string; value: number | string; color: string; emoji: string };

const MONTH_LABELS: Record<string, string> = {
  "01":"Jan","02":"Fév","03":"Mar","04":"Avr","05":"Mai","06":"Juin",
  "07":"Juil","08":"Aoû","09":"Sep","10":"Oct","11":"Nov","12":"Déc",
};

function fmtMonth(m: string) {
  const [y, mo] = m.split("-");
  return `${MONTH_LABELS[mo] || mo} ${y.slice(2)}`;
}

function fmtUsd(n: number) { return `${n.toLocaleString("fr-FR", { minimumFractionDigits: 0 })} $`; }
const revFormatter = (v: unknown): [string, string] => [fmtUsd(Number(v)), "Revenu"];
const growthFormatter = (v: unknown, n: unknown): [string, string] => [String(v), n === "properties" ? "Nouveaux biens" : "Cumul"];

export default function AdminDashboard() {
  const { token, user, isAuthenticated } = useAuth();
  const { t } = useI18n();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [revenue, setRevenue] = useState<AdminRevenue | null>(null);
  const [monthlyProps, setMonthlyProps] = useState<MonthlyPropertyStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return;
    Promise.all([
      getAdminStats(token),
      getAdminRevenue(token),
      getAdminMonthlyStats(token),
    ]).then(([s, r, mp]) => {
      setStats(s); setRevenue(r); setMonthlyProps(mp);
    }).catch((e) => {
      setError(e?.message || "Erreur de chargement");
    }).finally(() => setLoading(false));
  }, [token]);

  if (!isAuthenticated || user?.role !== "admin") {
    return <AdminShell title={t.admin.accessDenied}><p className="text-sm text-red-500">{t.admin.accessReserved}</p></AdminShell>;
  }

  const kpis: KpiCard[] = stats ? [
    { label: t.admin.kpi.users, value: stats.users, color: "text-info", emoji: "👥" },
    { label: t.admin.kpi.properties, value: stats.properties, color: "text-forest", emoji: "🏠" },
    { label: t.admin.kpi.pendingVerifications, value: stats.pendingVerifications, color: "text-gold", emoji: "🛂" },
    { label: t.admin.kpi.openReports, value: stats.openReports, color: "text-alert", emoji: "🚩" },
    { label: t.admin.kpi.activeAds, value: stats.activeAds, color: "text-info", emoji: "📢" },
    { label: t.admin.kpi.activeContracts, value: stats.activeContracts, color: "text-forest", emoji: "📄" },
  ] : [];

  const subRevenue = revenue?.subscriptions;
  const revTotal = revenue?.monthlyRevenue.reduce((a, b) => a + b.revenue, 0) || 0;
  const revChartData = (revenue?.monthlyRevenue || []).map((r) => ({ month: fmtMonth(r.month), revenue: r.revenue })).reverse();

  const growthChartData = [...monthlyProps].reverse().map((p) => ({ month: fmtMonth(p.month), properties: p.properties, cumulative: p.cumulative }));

  const sections = stats ? [
    { href: "/admin/utilisateurs", emoji: "👥", title: t.admin.users, desc: t.admin.sections.manageUsers, count: String(stats.users) },
    { href: "/admin/biens", emoji: "🏠", title: t.admin.properties, desc: t.admin.sections.moderateProperties, count: String(stats.properties) },
    { href: "/admin/verifications", emoji: "🛂", title: t.admin.verifications, desc: t.admin.sections.approveDocuments, count: `${stats.pendingVerifications} ${t.admin.status.pending}` },
    { href: "/admin/signalements", emoji: "🚩", title: t.admin.reports, desc: t.admin.sections.investigateReports, count: `${stats.openReports} ${t.admin.status.open}` },
    { href: "/admin/publicites", emoji: "📢", title: t.admin.advertisements, desc: t.admin.sections.manageAds, count: `${stats.activeAds} ${t.admin.status.active}` },
    { href: "/admin/abonnements", emoji: "💳", title: "Abonnements", desc: "Gérer les plans d'abonnement", count: subRevenue ? `${subRevenue.total} actifs` : "" },
  ] : [];

  return (
    <AdminShell title={t.admin.dashboard}>
      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-lg border bg-white p-4 shadow-sm animate-pulse">
                <div className="h-4 w-12 bg-gray-200 rounded mb-2" />
                <div className="h-3 w-24 bg-gray-100 rounded" />
              </div>
            ))}
          </div>
          <div className="h-48 bg-gray-100 rounded-lg animate-pulse" />
          <div className="h-48 bg-gray-100 rounded-lg animate-pulse" />
        </div>
      ) : error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm text-red-600">{error}</p>
          <button onClick={() => window.location.reload()} className="mt-3 rounded bg-red-600 px-4 py-1.5 text-xs text-white hover:bg-red-700">Réessayer</button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {kpis.map((k) => (
              <div key={k.label} className="rounded-lg border bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-lg">{k.emoji}</span>
                  <span className={`text-xl font-bold ${k.color}`}>{k.value}</span>
                </div>
                <div className="text-[10px] text-gray-500">{k.label}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {revChartData.length > 0 && (
              <div className="rounded-lg border bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-earth">Revenus (escrow mensuel)</span>
                  <span className="text-sm font-bold text-forest">{fmtUsd(revTotal)}</span>
                </div>
                <ResponsiveContainer width="100%" height={160}>
                  <BarChart data={revChartData} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 9 }} interval={1} />
                    <YAxis tick={{ fontSize: 9 }} tickFormatter={(v: string | number) => `${(Number(v) / 1000).toFixed(0)}k`} width={30} />
                        <Tooltip formatter={revFormatter} labelStyle={{ fontSize: 11 }} />
                    <Bar dataKey="revenue" fill="#1A7A3C" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
                {subRevenue && (
                  <div className="mt-2 flex gap-4 text-[10px] text-gray-500">
                    <span>Abonnements actifs: <strong className="text-earth">{subRevenue.total}</strong></span>
                    <span>Revenu abonnements: <strong className="text-earth">{fmtUsd(subRevenue.revenue)}</strong></span>
                  </div>
                )}
              </div>
            )}

            {growthChartData.length > 0 && (
              <div className="rounded-lg border bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-earth">Croissance des biens</span>
                  <span className="text-sm font-bold text-info">{growthChartData[growthChartData.length - 1]?.cumulative || 0} total</span>
                </div>
                <ResponsiveContainer width="100%" height={160}>
                  <ComposedChart data={growthChartData} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 9 }} interval={1} />
                    <YAxis tick={{ fontSize: 9 }} width={22} />
                    <Tooltip formatter={growthFormatter} labelStyle={{ fontSize: 11 }} />
                    <Bar dataKey="properties" fill="#C89B3C" radius={[4, 4, 0, 0]} name="properties" />
                    <Line type="monotone" dataKey="cumulative" stroke="#1A7A3C" strokeWidth={1.5} dot={false} name="cumulative" />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {sections.map((s) => (
              <Link key={s.href} href={s.href}>
                <div className="rounded-lg border bg-white p-4 shadow-sm hover:border-gold transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-2xl">{s.emoji}</span>
                    <span className="rounded-full bg-cream px-2.5 py-0.5 text-[10px] font-semibold text-gold">{s.count}</span>
                  </div>
                  <div className="text-sm font-semibold text-earth">{s.title}</div>
                  <div className="text-[10px] text-gray-500 mt-0.5">{s.desc}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
