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
  totalViews: number;
  totalFavorites: number;
  totalMessages: number;
  revenueChart: Array<{ month: string; revenue: number }>;
  properties: Array<{
    title: string;
    emoji: string;
    tenant: string;
    rent: string;
    paymentStatus: string;
  }>;
  listings: Array<{
    id: string;
    title: string;
    emoji: string;
    status: string;
    commune: string;
    priceUsd: number;
    listingType: string;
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
  property_id?: string;
  payer_id?: string;
  payee_id?: string;
  amount_usd: string;
  amount_cdf?: string;
  status: string;
  current_step: number;
  created_at?: string;
}

export interface Conversation {
  id: string;
  property_id?: string;
  property_title?: string;
  last_message?: string;
  last_message_at?: string;
  other_user_name?: string;
  other_user_initials?: string;
  created_at: string;
}

export interface ConversationDetail {
  id: string;
  property_id?: string | null;
  property_title?: string | null;
  other_user_id?: string | null;
  other_user_name: string;
  blocked_by_me: boolean;
  blocked_me: boolean;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  read_at?: string;
  created_at: string;
}

export interface RentalContract {
  id: string;
  property_id: string;
  title?: string;
  owner_id: string;
  tenant_id: string;
  tenant_name?: string;
  monthly_rent_usd: string;
  start_date: string;
  end_date?: string;
  status: string;
  payment_status: string;
  document_url?: string;
  created_at: string;
}

export interface VerificationStatus {
  trustLevel: number;
  verifications: Array<{
    type: string;
    status: string;
    created_at: string;
  }>;
}

export interface PropertyImage {
  id: string;
  url: string;
  sort_order: number;
  media_type?: "image" | "video";
  mime_type?: string | null;
  duration_seconds?: number | null;
  file_size_bytes?: number | null;
  thumbnail_url?: string | null;
}

export interface Review {
  id: string;
  reviewer_id: string;
  reviewer_name?: string;
  reviewee_id: string;
  property_id?: string;
  rating: number;
  comment?: string;
  created_at: string;
}

export interface Advertisement {
  id: string;
  title: string;
  image_url: string;
  link_url?: string;
  position: string;
  status: string;
  sort_order: number;
  start_date?: string;
  end_date?: string;
  created_at?: string;
}

export interface AdminUser {
  id: string;
  phone: string | null;
  email?: string | null;
  full_name?: string;
  role: string;
  trust_level: string;
  rating: string;
  review_count: number;
  created_at: string;
  avatar_initials?: string;
  suspended_at?: string | null;
  suspension_reason?: string | null;
}

export interface AdminVerification {
  id: string;
  user_id: string;
  user_name?: string;
  property_id?: string;
  type: string;
  status: string;
  document_url?: string;
  notes?: string;
  created_at: string;
}

export interface AdminStats {
  users: number;
  properties: number;
  pendingVerifications: number;
  openReports: number;
  activeAds: number;
  activeContracts: number;
}

export interface MonthlyRevenue {
  month: string;
  transactions: number;
  revenue: number;
}

export interface SubscriptionSummary {
  total: number;
  revenue: number;
}

export interface AdminRevenue {
  monthlyRevenue: MonthlyRevenue[];
  subscriptions: SubscriptionSummary;
}

export interface MonthlyPropertyStat {
  month: string;
  properties: number;
  cumulative: number;
}

export interface Report {
  id: string;
  reporter_id: string;
  property_id?: string;
  reported_user_id?: string;
  reason: string;
  description?: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface AdminProperty {
  id: string;
  title: string;
  commune: string;
  property_type: string;
  listing_type: string;
  price_usd: string;
  status: string;
  verification_badge: string;
  owner_name?: string;
  created_at: string;
}

export interface AdminContract {
  id: string;
  property_id: string;
  owner_id: string;
  tenant_id: string;
  monthly_rent_usd: number;
  status: string;
  payment_status: string;
  start_date: string;
  end_date?: string;
  created_at: string;
  property_title?: string;
  tenant_name?: string;
  owner_name?: string;
}

export interface VisitSlot {
  id: string;
  property_id: string;
  owner_id: string;
  date: string;
  start_time: string;
  end_time: string;
  max_visitors: number;
  owner_name?: string;
}

export interface VisitBooking {
  id: string;
  slot_id: string;
  visitor_id: string;
  status: string;
  message?: string;
  date: string;
  start_time: string;
  end_time: string;
  property_title?: string;
  emoji?: string;
}

export interface AppDocument {
  id: string;
  title: string;
  doc_type: string;
  file_url: string;
  file_size?: number;
  property_id?: string;
  property_title?: string;
  notes?: string;
  created_at: string;
}

export interface CommuneInfo {
  id: string;
  commune: string;
  description?: string;
  schools?: string;
  hospitals?: string;
  markets?: string;
  security?: string;
  transport?: string;
  banks?: string;
}

export interface PriceHistoryEntry {
  price_usd: string;
  price_cdf?: string;
  reason?: string;
  created_at: string;
  changed_by_name?: string;
}

export interface Receipt {
  id: string;
  contract_id: string;
  month: string;
  amount_usd: string;
  amount_cdf?: string;
  payment_date: string;
  payment_method: string;
  property_title?: string;
  emoji?: string;
  monthly_rent_usd?: string;
}
