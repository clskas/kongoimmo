import type {
  AgencyDashboard,
  ExchangeRate,
  OwnerDashboard,
  Property,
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

  const res = await fetch(`${API}${path}`, {
    ...fetchInit,
    headers,
    credentials: USE_HTTPONLY ? "include" : "same-origin",
    next: cacheSeconds ? { revalidate: cacheSeconds } : undefined,
    cache: cacheSeconds ? undefined : "no-store",
  });
  if (!res.ok) throw new Error(`API ${path}: ${res.status}`);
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

export function requestOtp(phone: string): Promise<{ message: string; mock?: string }> {
  return fetchJson("/auth/otp/request", {
    method: "POST",
    body: JSON.stringify({ phone }),
  });
}

export function verifyOtp(
  phone: string,
  code: string
): Promise<{ token: string; user: { id: string; phone: string; role: string } }> {
  if (USE_HTTPONLY) {
    return fetch("/api/auth/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, code }),
      credentials: "include",
    }).then(async (res) => {
      if (!res.ok) throw new Error("Auth failed");
      return res.json();
    });
  }
  return fetchJson("/auth/otp/verify", {
    method: "POST",
    body: JSON.stringify({ phone, code }),
  });
}

export async function logoutSession(): Promise<void> {
  if (USE_HTTPONLY) {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
  }
}

export { USE_HTTPONLY };
