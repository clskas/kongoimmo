-- KongoImmo Database Schema — PostgreSQL + PostGIS
-- Run via docker-compose or: psql -U kongoimmo -d kongoimmo -f schema.sql

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- USERS
-- ============================================================
CREATE TYPE user_role AS ENUM ('seeker', 'owner', 'agency', 'admin');
CREATE TYPE trust_level AS ENUM ('0', '1', '2', '3');

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  phone VARCHAR(20) UNIQUE NOT NULL,
  full_name VARCHAR(255),
  role user_role NOT NULL DEFAULT 'seeker',
  trust_level trust_level NOT NULL DEFAULT '0',
  avatar_initials VARCHAR(4),
  rating DECIMAL(2,1) DEFAULT 0,
  review_count INT DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE otp_codes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  phone VARCHAR(20) NOT NULL,
  code VARCHAR(6) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_otp_phone ON otp_codes(phone, expires_at);

-- ============================================================
-- AGENCY PROFILES
-- ============================================================
CREATE TABLE agency_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_name VARCHAR(255) NOT NULL,
  license_number VARCHAR(100),
  partner_tier VARCHAR(50) DEFAULT 'standard',
  portfolio_count INT DEFAULT 0,
  monthly_transactions INT DEFAULT 0,
  monthly_revenue_usd DECIMAL(12,2) DEFAULT 0,
  client_rating DECIMAL(2,1) DEFAULT 0,
  partner_since DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- PROPERTIES
-- ============================================================
CREATE TYPE property_type AS ENUM ('villa', 'apartment', 'house', 'office', 'land', 'commercial');
CREATE TYPE listing_type AS ENUM ('rent', 'sale');
CREATE TYPE property_status AS ENUM ('draft', 'active', 'rented', 'sold', 'archived');
CREATE TYPE verification_badge AS ENUM ('certified', 'identity_verified', 'pending', 'unverified', 'partner');

CREATE TABLE properties (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id UUID NOT NULL REFERENCES users(id),
  agency_id UUID REFERENCES agency_profiles(id),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  property_type property_type NOT NULL,
  listing_type listing_type NOT NULL DEFAULT 'rent',
  commune VARCHAR(100) NOT NULL,
  address_detail TEXT,
  location GEOGRAPHY(POINT, 4326) NOT NULL,
  bedrooms INT DEFAULT 0,
  bathrooms INT DEFAULT 0,
  area_sqm DECIMAL(10,2),
  price_usd DECIMAL(12,2) NOT NULL,
  price_cdf DECIMAL(15,2),
  amenities TEXT[] DEFAULT '{}',
  status property_status NOT NULL DEFAULT 'active',
  verification_badge verification_badge DEFAULT 'unverified',
  emoji VARCHAR(10) DEFAULT '🏠',
  view_count INT DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_properties_location ON properties USING GIST(location);
CREATE INDEX idx_properties_commune ON properties(commune);
CREATE INDEX idx_properties_type ON properties(property_type);
CREATE INDEX idx_properties_status ON properties(status);

CREATE TABLE property_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- FAVORITES
-- ============================================================
CREATE TABLE favorites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, property_id)
);

-- ============================================================
-- MESSAGING
-- ============================================================
CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID REFERENCES properties(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE conversation_participants (
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (conversation_id, user_id)
);

CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES users(id),
  body TEXT NOT NULL,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_messages_conversation ON messages(conversation_id, created_at);

-- ============================================================
-- VERIFICATIONS
-- ============================================================
CREATE TYPE verification_type AS ENUM ('identity', 'property_title');
CREATE TYPE verification_status AS ENUM ('pending', 'approved', 'rejected');

CREATE TABLE verifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id),
  property_id UUID REFERENCES properties(id),
  type verification_type NOT NULL,
  status verification_status NOT NULL DEFAULT 'pending',
  document_url TEXT,
  notes TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- ESCROW
-- ============================================================
CREATE TYPE escrow_status AS ENUM (
  'initiated', 'accepted', 'paid', 'keys_confirmed', 'released', 'cancelled'
);

CREATE TABLE escrow_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID NOT NULL REFERENCES properties(id),
  payer_id UUID NOT NULL REFERENCES users(id),
  payee_id UUID NOT NULL REFERENCES users(id),
  amount_usd DECIMAL(12,2) NOT NULL,
  amount_cdf DECIMAL(15,2),
  status escrow_status NOT NULL DEFAULT 'initiated',
  current_step INT NOT NULL DEFAULT 1,
  payment_method VARCHAR(50),
  fee_percent DECIMAL(4,2) DEFAULT 2.5,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- REVIEWS & REPORTS
-- ============================================================
CREATE TABLE reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reviewer_id UUID NOT NULL REFERENCES users(id),
  reviewee_id UUID NOT NULL REFERENCES users(id),
  property_id UUID REFERENCES properties(id),
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TYPE report_reason AS ENUM ('fraud', 'fake_listing', 'harassment', 'other');
CREATE TYPE report_status AS ENUM ('open', 'investigating', 'resolved', 'dismissed');

CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reporter_id UUID NOT NULL REFERENCES users(id),
  property_id UUID REFERENCES properties(id),
  reported_user_id UUID REFERENCES users(id),
  reason report_reason NOT NULL,
  description TEXT,
  status report_status NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- RENTAL CONTRACTS
-- ============================================================
CREATE TYPE contract_status AS ENUM ('active', 'pending', 'terminated', 'expired');
CREATE TYPE payment_status AS ENUM ('paid', 'late', 'pending');

CREATE TABLE rental_contracts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID NOT NULL REFERENCES properties(id),
  owner_id UUID NOT NULL REFERENCES users(id),
  tenant_id UUID NOT NULL REFERENCES users(id),
  monthly_rent_usd DECIMAL(12,2) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  status contract_status NOT NULL DEFAULT 'active',
  payment_status payment_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- EXCHANGE RATES (mock BCC)
-- ============================================================
CREATE TABLE exchange_rates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  from_currency VARCHAR(3) NOT NULL DEFAULT 'USD',
  to_currency VARCHAR(3) NOT NULL DEFAULT 'CDF',
  rate DECIMAL(12,2) NOT NULL,
  source VARCHAR(50) DEFAULT 'BCC',
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed data: see seed.sql (loaded after schema on docker init)
