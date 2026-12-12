import type {
  AdminContract,
  AdminProperty,
  AdminRevenue,
  AdminStats,
  AdminUser,
  AdminVerification,
  Advertisement,
  AgencyDashboard,
  Conversation,
  EscrowTransaction,
  ExchangeRate,
  Message,
  ConversationDetail,
  MonthlyPropertyStat,
  OwnerDashboard,
  Property,
  PropertyImage,
  RentalContract,
  Report,
  Review,
  VerificationStatus,
} from "./types";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const USE_HTTPONLY = process.env.NEXT_PUBLIC_USE_HTTPONLY_AUTH === "true";

interface PaginatedProperties {
  data: Property[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

async function fetchJson<T>(
  path: string,
  init?: RequestInit & { cacheSeconds?: number }
): Promise<T> {
  const { cacheSeconds, ...fetchInit } = init ?? {};
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(fetchInit.headers as Record<string, string>),
  };

  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      ...fetchInit,
      headers,
      credentials: USE_HTTPONLY ? "include" : "same-origin",
      next: cacheSeconds ? { revalidate: cacheSeconds } : undefined,
      cache: cacheSeconds ? undefined : "no-store",
    });
  } catch {
    throw new Error("Impossible de joindre le serveur. Vérifiez votre connexion.");
  }

  if (!res.ok) {
    let message = "Une erreur est survenue. Réessayez.";
    try {
      const body = await res.json();
      const raw =
        (typeof body?.message === "string" && body.message) ||
        (Array.isArray(body?.message) && body.message[0]) ||
        (typeof body?.error === "string" && body.error) ||
        "";
      if (raw && !String(raw).startsWith("API ")) message = String(raw);
      else if (res.status === 401) message = "Session expirée. Veuillez vous reconnecter.";
      else if (res.status === 403) message = "Vous n'avez pas accès à cette action.";
      else if (res.status === 404) message = "Ressource introuvable.";
      else if (res.status >= 500) message = "Service temporairement indisponible.";
    } catch { /* ignore parse */ }
    throw new Error(message);
  }
  return res.json();
}

export function getProperties(
  params?: Record<string, string>,
  options?: { cacheSeconds?: number }
): Promise<Property[]> {
  const qs = params ? "?" + new URLSearchParams(params).toString() : "";
  return fetchJson<PaginatedProperties | Property[]>(`/properties${qs}`, {
    cacheSeconds: options?.cacheSeconds ?? 60,
  }).then((body) => (Array.isArray(body) ? body : body.data));
}

export function getProperty(id: string): Promise<Property> {
  return fetchJson<Property>(`/properties/${id}`, { cacheSeconds: 120 });
}

export function getExchangeRate(): Promise<ExchangeRate> {
  return fetchJson<ExchangeRate>("/exchange-rate", { cacheSeconds: 300 });
}

export function getOwnerDashboard(token: string): Promise<OwnerDashboard> {
  return fetchJson<OwnerDashboard>("/dashboard/owner", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function getAgencyDashboard(token: string): Promise<AgencyDashboard> {
  return fetchJson<AgencyDashboard>("/dashboard/agency", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function getFavorites(token: string): Promise<Property[]> {
  return fetchJson<Property[]>("/favorites", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function addFavorite(token: string, propertyId: string): Promise<void> {
  return fetchJson("/favorites", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ propertyId }),
  });
}

export function removeFavorite(token: string, propertyId: string): Promise<void> {
  return fetchJson(`/favorites/${propertyId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}

/** Identifiant de connexion : numéro de téléphone (SMS) ou adresse e-mail. */
export type LoginTarget = { phone: string } | { email: string };

export interface SessionUser {
  id: string;
  phone: string | null;
  email: string | null;
  role: string;
}

type OtpRequestResult = { message: string; channel?: "phone" | "email"; mock?: string; alreadyLinked?: boolean };

export function requestOtp(target: LoginTarget): Promise<OtpRequestResult> {
  return fetchJson("/auth/otp/request", {
    method: "POST",
    body: JSON.stringify(target),
  });
}

export function verifyOtp(
  target: LoginTarget,
  code: string
): Promise<{ token: string; user: SessionUser }> {
  if (USE_HTTPONLY) {
    return fetch("/api/auth/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...target, code }),
      credentials: "include",
    }).then(async (res) => {
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.message || "Code invalide ou expiré");
      }
      return res.json();
    });
  }
  return fetchJson("/auth/otp/verify", {
    method: "POST",
    body: JSON.stringify({ ...target, code }),
  });
}

/** Envoie un code au téléphone / à l'e-mail à lier au compte connecté. */
export function requestLink(token: string, target: LoginTarget): Promise<OtpRequestResult> {
  return fetchJson("/auth/link/request", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(target),
  });
}

/** Valide le code et lie l'identifiant ; renvoie un nouveau jeton. */
export function verifyLink(
  token: string,
  target: LoginTarget,
  code: string
): Promise<{ message: string; token: string; user: SessionUser }> {
  return fetchJson("/auth/link/verify", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ ...target, code }),
  });
}

export async function logoutSession(): Promise<void> {
  if (USE_HTTPONLY) {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
  }
}

export function getConversations(token: string): Promise<Conversation[]> {
  return fetchJson<Conversation[]>("/conversations", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function createConversation(token: string, recipientId: string, propertyId?: string): Promise<Conversation> {
  return fetchJson<Conversation>("/conversations", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ recipientId, propertyId }),
  });
}

export function getMessages(token: string, conversationId: string): Promise<Message[]> {
  return fetchJson<Message[]>(`/conversations/${conversationId}/messages`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function sendMessage(token: string, conversationId: string, body: string): Promise<Message> {
  return fetchJson<Message>(`/conversations/${conversationId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ body }),
  });
}

export function deleteMessage(token: string, conversationId: string, messageId: string): Promise<void> {
  return fetchJson<void>(`/conversations/${conversationId}/messages/${messageId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function getConversation(token: string, id: string): Promise<ConversationDetail> {
  return fetchJson<ConversationDetail>(`/conversations/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function blockUser(token: string, userId: string): Promise<void> {
  return fetchJson<void>("/blocks", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ userId }),
  });
}

export function unblockUser(token: string, userId: string): Promise<void> {
  return fetchJson<void>(`/blocks/${userId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function deleteConversation(token: string, id: string): Promise<void> {
  return fetchJson<void>(`/conversations/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function createProperty(token: string, data: Record<string, unknown>): Promise<Property> {
  return fetchJson<Property>("/properties", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
}

export function getContracts(token: string): Promise<RentalContract[]> {
  return fetchJson<RentalContract[]>("/rental-contracts", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function getVerificationMe(token: string): Promise<VerificationStatus> {
  return fetchJson<VerificationStatus>("/verifications/me", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function submitVerification(token: string, type: "identity" | "property_title", propertyId?: string): Promise<unknown> {
  return fetchJson(`/verifications/${type === "identity" ? "identity" : "property"}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ propertyId }),
  });
}

export function createEscrowTransaction(token: string, data: { propertyId: string; payeeId: string; amountUsd: number }): Promise<EscrowTransaction> {
  return fetchJson<EscrowTransaction>("/escrow/transactions", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
}

export function advanceEscrow(token: string, transactionId: string): Promise<EscrowTransaction> {
  return fetchJson<EscrowTransaction>(`/escrow/transactions/${transactionId}/advance`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function getEscrowTransactions(token: string): Promise<EscrowTransaction[]> {
  return fetchJson<EscrowTransaction[]>("/escrow/transactions", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function createReview(token: string, data: { revieweeId: string; propertyId?: string; rating: number; comment?: string }): Promise<unknown> {
  return fetchJson("/reviews", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
}

export function createReport(token: string, data: { propertyId?: string; reportedUserId?: string; reason: string; description?: string }): Promise<unknown> {
  return fetchJson("/reports", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
}

export function getPropertyImages(propertyId: string): Promise<PropertyImage[]> {
  return fetchJson<PropertyImage[]>(`/properties/${propertyId}/images`);
}

/** Préfixe l'URL API pour les chemins relatifs /uploads/... */
export function mediaUrl(url: string): string {
  if (!url) return url;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${API}${url.startsWith("/") ? "" : "/"}${url}`;
}

export async function uploadPropertyMedia(
  token: string,
  propertyId: string,
  file: File,
  options?: { durationSeconds?: number },
): Promise<{ url: string; mediaType: string; image: PropertyImage }> {
  const form = new FormData();
  form.append("file", file);
  form.append("propertyId", propertyId);
  if (options?.durationSeconds != null) {
    form.append("durationSeconds", String(options.durationSeconds));
  }
  const res = await fetch(`${API}/uploads/property-media`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
    credentials: USE_HTTPONLY ? "include" : "same-origin",
  });
  if (!res.ok) {
    let message = "Upload impossible.";
    try {
      const body = await res.json();
      message = body?.message || body?.error || message;
    } catch { /* ignore */ }
    throw new Error(message);
  }
  return res.json();
}

export function deletePropertyMedia(token: string, propertyId: string, mediaId: string): Promise<{ ok: boolean }> {
  return fetchJson<{ ok: boolean }>(`/properties/${propertyId}/images/${mediaId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function getReviewsForUser(userId: string): Promise<Review[]> {
  return fetchJson<Review[]>(`/reviews/user/${userId}`);
}

export function updateReview(token: string, id: string, data: { rating?: number; comment?: string }): Promise<Review> {
  return fetchJson<Review>(`/reviews/${id}`, {
    method: "PUT", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(data),
  });
}

export function deleteReview(token: string, id: string): Promise<void> {
  return fetchJson<void>(`/reviews/${id}`, {
    method: "DELETE", headers: { Authorization: `Bearer ${token}` },
  });
}

export function getAdvertisements(position?: string): Promise<Advertisement[]> {
  const qs = position ? `?position=${position}` : "";
  return fetchJson<Advertisement[]>(`/advertisements${qs}`, { cacheSeconds: 120 });
}

export function getAllAdvertisements(token: string): Promise<Advertisement[]> {
  return fetchJson<Advertisement[]>("/advertisements/all", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function createAdvertisement(token: string, data: Record<string, unknown>): Promise<Advertisement> {
  return fetchJson<Advertisement>("/advertisements", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
}

export function updateAdvertisement(token: string, id: string, data: Record<string, unknown>): Promise<Advertisement> {
  return fetchJson<Advertisement>(`/advertisements/${id}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
}

export function deleteAdvertisement(token: string, id: string): Promise<void> {
  return fetchJson(`/advertisements/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function getAdminUsers(token: string): Promise<AdminUser[]> {
  return fetchJson<AdminUser[]>("/admin/users", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function updateAdminUser(token: string, id: string, data: Record<string, unknown>): Promise<void> {
  return fetchJson(`/admin/users/${id}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
}

export function getAdminVerifications(token: string, status?: string): Promise<AdminVerification[]> {
  const qs = status ? `?status=${status}` : "";
  return fetchJson<AdminVerification[]>(`/admin/verifications${qs}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function updateAdminVerification(token: string, id: string, data: Record<string, unknown>): Promise<void> {
  return fetchJson(`/admin/verifications/${id}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
}

export function getAdminProperties(token: string): Promise<AdminProperty[]> {
  return fetchJson<AdminProperty[]>("/admin/properties", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function updateAdminProperty(token: string, id: string, data: Record<string, unknown>): Promise<void> {
  return fetchJson(`/admin/properties/${id}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
}

export function deleteAdminProperty(token: string, id: string): Promise<void> {
  return fetchJson(`/admin/properties/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function deleteAdminUser(token: string, id: string): Promise<void> {
  return fetchJson(`/admin/users/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function getAdminContracts(token: string): Promise<AdminContract[]> {
  return fetchJson<AdminContract[]>("/admin/contracts", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function getUserProfile(token: string): Promise<AdminUser> {
  return fetchJson<AdminUser>("/users/me", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function updateUserProfile(token: string, data: Record<string, unknown>): Promise<void> {
  return fetchJson("/users/me", {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
}

export function getAdminStats(token: string): Promise<AdminStats> {
  return fetchJson<AdminStats>("/admin/stats", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function getAdminRevenue(token: string): Promise<AdminRevenue> {
  return fetchJson<AdminRevenue>("/admin/revenue", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function getAdminMonthlyStats(token: string): Promise<MonthlyPropertyStat[]> {
  return fetchJson<MonthlyPropertyStat[]>("/admin/stats/monthly", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function getReports(token: string, status?: string): Promise<Report[]> {
  const qs = status ? `?status=${status}` : "";
  return fetchJson<Report[]>(`/reports${qs}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function updateReportStatus(token: string, id: string, status: string): Promise<void> {
  return fetchJson(`/reports/${id}/status`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
}

/* eslint-disable @typescript-eslint/no-explicit-any */
type Json = any;

export function getVisitSlots(propertyId: string, date?: string): Promise<Json[]> {
  const qs = date ? `?date=${date}` : "";
  return fetchJson<Json[]>(`/visits/slots/${propertyId}${qs}`);
}

export function createVisitSlot(token: string, data: Record<string, unknown>): Promise<Json> {
  return fetchJson("/visits/slots", {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(data),
  });
}

export function bookVisitSlot(token: string, slotId: string, message?: string): Promise<Json> {
  return fetchJson("/visits/bookings", {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ slotId, message }),
  });
}

export function getMyVisitBookings(token: string): Promise<Json[]> {
  return fetchJson<Json[]>("/visits/bookings/mine", { headers: { Authorization: `Bearer ${token}` } });
}

export function updateVisitBookingStatus(token: string, id: string, status: string): Promise<void> {
  return fetchJson(`/visits/bookings/${id}/status`, {
    method: "PUT", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ status }),
  });
}

export function getMyVisitSlots(token: string): Promise<Json[]> {
  return fetchJson<Json[]>("/visits/my-slots", { headers: { Authorization: `Bearer ${token}` } });
}

export function getDocuments(token: string): Promise<Json[]> {
  return fetchJson<Json[]>("/documents", { headers: { Authorization: `Bearer ${token}` } });
}

export function createDocument(token: string, data: Record<string, unknown>): Promise<Json> {
  return fetchJson("/documents", {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(data),
  });
}

export function deleteDocument(token: string, id: string): Promise<void> {
  return fetchJson(`/documents/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
}

export function getPriceHistory(propertyId: string): Promise<Json[]> {
  return fetchJson<Json[]>(`/price-history/${propertyId}`);
}

export function getCommuneInfo(): Promise<Json[]> {
  return fetchJson<Json[]>("/commune-info");
}

export function getCommuneInfoByName(commune: string): Promise<Json> {
  return fetchJson<Json>(`/commune-info/${encodeURIComponent(commune)}`);
}

export function getReceipts(token: string): Promise<Json[]> {
  return fetchJson<Json[]>("/receipts", { headers: { Authorization: `Bearer ${token}` } });
}

export function createReceipt(token: string, data: Record<string, unknown>): Promise<Json> {
  return fetchJson("/receipts", {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(data),
  });
}

export function updateReceipt(token: string, id: string, data: Record<string, unknown>): Promise<Json> {
  return fetchJson(`/receipts/${id}`, {
    method: "PUT", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(data),
  });
}

export function deleteReceipt(token: string, id: string): Promise<void> {
  return fetchJson<void>(`/receipts/${id}`, {
    method: "DELETE", headers: { Authorization: `Bearer ${token}` },
  });
}

export function deleteVisitSlot(token: string, id: string): Promise<void> {
  return fetchJson<void>(`/visits/slots/${id}`, {
    method: "DELETE", headers: { Authorization: `Bearer ${token}` },
  });
}

export function getAdminSubscriptionPlans(token: string): Promise<any[]> {
  return fetchJson<any[]>(`/admin/subscription-plans`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function createAdminSubscriptionPlan(token: string, data: any): Promise<any> {
  return fetchJson<any>(`/admin/subscription-plans`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
}

export function updateAdminSubscriptionPlan(token: string, id: string, data: any): Promise<any> {
  return fetchJson<any>(`/admin/subscription-plans/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
}

export function deleteAdminSubscriptionPlan(token: string, id: string): Promise<void> {
  return fetchJson<void>(`/admin/subscription-plans/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function getAdminSubscriptions(token: string): Promise<any[]> {
  return fetchJson<any[]>(`/admin/subscriptions`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function updateAdminSubscriptionStatus(token: string, id: string, status: string): Promise<any> {
  return fetchJson<any>(`/admin/subscriptions/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ status }),
  });
}

export function getSubscriptionPlans(): Promise<any[]> {
  return fetchJson<any[]>(`/subscription-plans`);
}

export function getMySubscription(token: string): Promise<any> {
  return fetchJson<any>(`/subscriptions/my`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function subscribeToPlan(token: string, planId: string, autoRenew = true): Promise<any> {
  return fetchJson<any>(`/subscriptions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ planId, autoRenew }),
  });
}

export { USE_HTTPONLY };

// ── Administration : suspension, escrow, avis, audit ──────────────────────

export function suspendAdminUser(token: string, id: string, reason?: string): Promise<void> {
  return fetchJson(`/admin/users/${id}/suspend`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ reason }),
  });
}

export function unsuspendAdminUser(token: string, id: string): Promise<void> {
  return fetchJson(`/admin/users/${id}/unsuspend`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export interface AdminEscrow {
  id: string;
  status: string;
  current_step: number;
  amount_usd: string;
  amount_cdf?: string | null;
  payment_method?: string | null;
  created_at: string;
  property_title: string;
  payer_name?: string | null;
  payer_phone: string;
  payee_name?: string | null;
  payee_phone: string;
}

export function getAdminEscrow(token: string, status?: string): Promise<AdminEscrow[]> {
  const qs = status ? `?status=${encodeURIComponent(status)}` : "";
  return fetchJson<AdminEscrow[]>(`/admin/escrow${qs}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function cancelAdminEscrow(token: string, id: string, reason?: string): Promise<void> {
  return fetchJson(`/admin/escrow/${id}/cancel`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ reason }),
  });
}

export interface AdminReview {
  id: string;
  rating: number;
  comment?: string | null;
  created_at: string;
  reviewer_name?: string | null;
  reviewer_phone: string;
  reviewee_name?: string | null;
  property_title?: string | null;
}

export function getAdminReviews(token: string): Promise<AdminReview[]> {
  return fetchJson<AdminReview[]>("/admin/reviews", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function deleteAdminReview(token: string, id: string): Promise<void> {
  return fetchJson(`/admin/reviews/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export interface AdminAuditEntry {
  id: string;
  action: string;
  target_type: string;
  target_id?: string | null;
  details?: Record<string, unknown> | null;
  created_at: string;
  admin_name?: string | null;
  admin_phone?: string | null;
}

export function getAdminAuditLog(token: string): Promise<AdminAuditEntry[]> {
  return fetchJson<AdminAuditEntry[]>("/admin/audit-log", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

/** Suppression définitive du compte (exigence Google Play / App Store). */
export function deleteMyAccount(token: string): Promise<void> {
  return fetchJson("/users/me", {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}
