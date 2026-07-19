/** User-facing French labels for roles and statuses (never show raw enums). */

export const ROLE_LABELS: Record<string, string> = {
  seeker: "Chercheur",
  owner: "Propriétaire",
  agency: "Agence",
  admin: "Administrateur",
};

export const STATUS_LABELS: Record<string, string> = {
  pending: "En attente",
  active: "Actif",
  inactive: "Inactif",
  cancelled: "Annulé",
  expired: "Expiré",
  trial: "Essai",
  paid: "Payé",
  unpaid: "Non payé",
  late: "En retard",
  initiated: "Initiée",
  accepted: "Acceptée",
  keys_confirmed: "Clés confirmées",
  released: "Libérée",
  completed: "Terminé",
  rejected: "Rejeté",
  approved: "Approuvé",
  open: "Ouvert",
  closed: "Fermé",
  draft: "Brouillon",
  published: "Publié",
  archived: "Archivé",
  confirmed: "Confirmé",
  cancelled_by_user: "Annulé",
};

export function roleLabel(role?: string | null): string {
  if (!role) return "";
  return ROLE_LABELS[role] || role;
}

export function statusLabel(status?: string | null): string {
  if (!status) return "";
  return STATUS_LABELS[status] || status;
}
