-- Index composites pour requêtes fréquentes (recherche + pagination)
CREATE INDEX IF NOT EXISTS idx_properties_status_created ON properties(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_properties_listing_price ON properties(listing_type, price_usd) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_properties_commune_status ON properties(commune, status);
CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_otp_phone_used ON otp_codes(phone, used, expires_at);

-- Table de suivi des migrations (créée aussi par le runner si absente)
CREATE TABLE IF NOT EXISTS schema_migrations (
  version VARCHAR(255) PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
