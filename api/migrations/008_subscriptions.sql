-- Subscription plans & user subscriptions
CREATE TABLE IF NOT EXISTS subscription_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  description TEXT,
  price_usd DECIMAL(10,2) NOT NULL,
  duration_days INT NOT NULL DEFAULT 30,
  features TEXT[] DEFAULT '{}',
  max_properties INT DEFAULT -1,
  max_ads INT DEFAULT -1,
  priority_support BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES subscription_plans(id),
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active','expired','cancelled','trial')),
  starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  auto_renew BOOLEAN DEFAULT TRUE,
  payment_method VARCHAR(50),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Contract signing (add signed fields to rental_contracts)
ALTER TABLE rental_contracts ADD COLUMN IF NOT EXISTS signed_by_owner BOOLEAN DEFAULT FALSE;
ALTER TABLE rental_contracts ADD COLUMN IF NOT EXISTS signed_by_tenant BOOLEAN DEFAULT FALSE;
ALTER TABLE rental_contracts ADD COLUMN IF NOT EXISTS signed_at TIMESTAMPTZ;
ALTER TABLE rental_contracts ADD COLUMN IF NOT EXISTS document_url TEXT;
ALTER TABLE rental_contracts ADD COLUMN IF NOT EXISTS signature_hash VARCHAR(64);

-- User presence tracking
CREATE TABLE IF NOT EXISTS user_presence (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  is_online BOOLEAN DEFAULT FALSE,
  last_seen_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Share links
CREATE TABLE IF NOT EXISTS share_links (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slug VARCHAR(12) UNIQUE NOT NULL,
  click_count INT DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_share_links_slug ON share_links(slug);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_user ON user_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscription_plans_active ON subscription_plans(is_active, sort_order);

-- Seed default plans
INSERT INTO subscription_plans (name, description, price_usd, duration_days, features, max_properties, max_ads, priority_support, sort_order) VALUES
  ('Gratuit', 'Pour découvrir la plateforme', 0, 9999, ARRAY['1 annonce active', 'Visites illimitées', 'Messagerie'], 1, 0, FALSE, 1),
  ('Standard', 'Pour les propriétaires réguliers', 15, 30, ARRAY['5 annonces actives', 'Visites illimitées', 'Messagerie', 'Contrats & quittances', 'Statistiques de base'], 5, 5, FALSE, 2),
  ('Premium', 'Pour les professionnels', 35, 30, ARRAY['20 annonces actives', 'Visites illimitées', 'Messagerie prioritaire', 'Contrats & quittances', 'Statistiques avancées', 'Badge vérifié', 'Support prioritaire'], 20, 20, TRUE, 3),
  ('Agence', 'Pour les agences immobilières', 79, 30, ARRAY['Annonces illimitées', 'Visites illimitées', 'Messagerie prioritaire', 'Contrats & quittances', 'Statistiques avancées', 'Badge certifié', 'Support prioritaire', 'API accès', 'Portail agence'], -1, -1, TRUE, 4)
ON CONFLICT DO NOTHING;
