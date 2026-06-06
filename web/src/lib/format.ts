export function formatUsd(amount: number): string {
  return `${amount.toLocaleString("fr-FR")} $`;
}

export function formatCdf(amount: number): string {
  return `${Math.round(amount).toLocaleString("fr-FR")} CDF`;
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
