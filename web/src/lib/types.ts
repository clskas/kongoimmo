export type ListingType = "rent" | "sale";
export type VerificationBadge =
  | "certified"
  | "identity_verified"
  | "pending"
  | "unverified"
  | "partner";

export interface PropertyOwner {
  id: string;
  name: string;
  initials: string;
  rating: number;
}

export interface Property {
  id: string;
  title: string;
  description?: string;
  propertyType: string;
  listingType: ListingType;
  commune: string;
  addressDetail?: string;
  lat?: number;
  lng?: number;
  bedrooms: number;
  bathrooms: number;
  areaSqm?: number;
  priceUsd: number;
  priceCdf?: number | null;
  amenities: string[];
  verificationBadge: VerificationBadge;
  emoji: string;
  viewCount?: number;
  owner?: PropertyOwner;
}

export interface ExchangeRate {
  from: string;
  to: string;
  rate: number;
  source: string;
}

export interface OwnerDashboard {
  monthlyRevenue: number;
  pendingPayments: number;
  occupancyRate: number;
  vacantProperties: number;
  properties: Array<{
    title: string;
    emoji: string;
    tenant: string;
    rent: string;
    paymentStatus: string;
  }>;
}

export interface AgencyDashboard {
  companyName: string;
  partnerTier: string;
  portfolioCount: number;
  monthlyTransactions: number;
  monthlyRevenueUsd: number;
  clientRating: number;
  recentProperties?: Array<{
    title: string;
    price_usd: number;
    commune: string;
    emoji: string;
    listing_type: string;
    verification_badge: string;
  }>;
}

export interface EscrowTransaction {
  id: string;
  property_title?: string;
  amount_usd: string;
  status: string;
  current_step: number;
}
