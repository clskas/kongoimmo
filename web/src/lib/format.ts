export function formatUsd(amount: number): string {
  return `${Number(amount).toLocaleString("fr-FR")} $`;
}

export function formatCdf(amount: number): string {
  return `${Math.round(Number(amount)).toLocaleString("fr-FR")} FC`;
}

/** Alias historique — CDF = Franc Congolais (FC) */
export const formatFc = formatCdf;

export const DEFAULT_USD_CDF_RATE = 2800;

export function usdToCdf(
  usd: number,
  rate: number = DEFAULT_USD_CDF_RATE,
  priceCdf?: number | null,
): number {
  if (priceCdf != null && !Number.isNaN(Number(priceCdf))) return Number(priceCdf);
  return Number(usd) * rate;
}

export type DualPriceOpts = {
  rate?: number;
  priceCdf?: number | null;
  perMonth?: boolean;
  compact?: boolean;
};

/** Affichage double devise (style apps immo RDC) : "1 200 $ /mois" + "≈ 3 360 000 FC" */
export function formatDualPrice(usd: number, opts: DualPriceOpts = {}) {
  const rate = opts.rate ?? DEFAULT_USD_CDF_RATE;
  const cdf = usdToCdf(usd, rate, opts.priceCdf);
  const suffix = opts.perMonth ? " /mois" : "";
  return {
    usd: `${formatUsd(usd)}${suffix}`,
    cdf: `≈ ${formatCdf(cdf)}`,
    primary: `${formatUsd(usd)}${suffix}`,
    secondary: `≈ ${formatCdf(cdf)}`,
    line: opts.compact
      ? `${formatUsd(usd)}${suffix} · ≈ ${formatCdf(cdf)}`
      : `${formatUsd(usd)}${suffix}`,
    cdfValue: cdf,
    rate,
  };
}

export function listingLabel(type: string): string {
  return type === "rent" ? "Location" : "Vente";
}

export function badgeLabel(badge: string): string {
  const map: Record<string, string> = {
    certified: "Bien certifié 🟢",
    identity_verified: "Identité vérifiée 🔵",
    pending: "En vérification",
    unverified: "Non vérifié",
    partner: "Agence partenaire 🥇",
  };
  return map[badge] || badge;
}

export function badgeVariant(
  badge: string
): "success" | "warning" | "danger" | "info" | "neutral" {
  const map: Record<string, "success" | "warning" | "danger" | "info" | "neutral"> = {
    certified: "success",
    identity_verified: "info",
    pending: "warning",
    unverified: "danger",
    partner: "neutral",
  };
  return map[badge] || "neutral";
}
