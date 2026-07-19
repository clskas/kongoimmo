-- KongoImmo E2E seed (lat/lng, no PostGIS required)
-- Idempotent via fixed UUIDs + ON CONFLICT

INSERT INTO users (id, phone, full_name, role, trust_level, avatar_initials, rating, review_count) VALUES
  ('a0000000-0000-4000-8000-000000000001', '+243900000001', 'Jean Kabila', 'owner', '2', 'JK', 4.8, 23),
  ('a0000000-0000-4000-8000-000000000002', '+243900000002', 'Marie Ngalula', 'owner', '2', 'MN', 4.5, 12),
  ('a0000000-0000-4000-8000-000000000003', '+243900000003', 'Paul Kasongo', 'seeker', '1', 'PK', 0, 0),
  ('a0000000-0000-4000-8000-000000000004', '+243900000004', 'Anne Mbuyi', 'seeker', '0', 'AM', 0, 0),
  ('a0000000-0000-4000-8000-000000000005', '+243900000005', 'Admin KongoImmo', 'admin', '3', 'AD', 5.0, 0),
  ('a0000000-0000-4000-8000-000000000006', '+243900000006', 'Immo Congo SARL', 'agency', '3', 'IC', 4.9, 87),
  ('a0000000-0000-4000-8000-000000000007', '+243900000007', 'Claire Tshisekedi', 'owner', '1', 'CT', 4.2, 5),
  ('a0000000-0000-4000-8000-000000000008', '+243900000008', 'David Mulumba', 'seeker', '0', 'DM', 0, 0)
ON CONFLICT (id) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  role = EXCLUDED.role,
  trust_level = EXCLUDED.trust_level;

INSERT INTO agency_profiles (id, user_id, company_name, license_number, partner_tier, portfolio_count, monthly_transactions, monthly_revenue_usd, client_rating, partner_since) VALUES
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000006', 'Immo Congo SARL', 'AG-KIN-2025-0042', 'gold', 47, 12, 8400.00, 4.9, '2025-01-15')
ON CONFLICT (id) DO NOTHING;

INSERT INTO exchange_rates (rate) VALUES (2800.00);

-- Plans (fixed IDs for subscriptions)
INSERT INTO subscription_plans (id, name, description, price_usd, duration_days, features, max_properties, max_ads, priority_support, sort_order, is_active) VALUES
  ('d0000000-0000-4000-8000-000000000001', 'Gratuit', 'Pour découvrir la plateforme', 0, 9999, ARRAY['1 annonce active', 'Visites illimitées', 'Messagerie'], 1, 0, FALSE, 1, TRUE),
  ('d0000000-0000-4000-8000-000000000002', 'Standard', 'Pour les propriétaires réguliers', 15, 30, ARRAY['5 annonces', 'Contrats', 'Stats'], 5, 5, FALSE, 2, TRUE),
  ('d0000000-0000-4000-8000-000000000003', 'Premium', 'Pour les professionnels', 35, 30, ARRAY['20 annonces', 'Badge', 'Support'], 20, 20, TRUE, 3, TRUE),
  ('d0000000-0000-4000-8000-000000000004', 'Agence', 'Pour les agences', 79, 30, ARRAY['Illimité', 'Portail agence'], -1, -1, TRUE, 4, TRUE)
ON CONFLICT (id) DO UPDATE SET
  price_usd = EXCLUDED.price_usd,
  is_active = TRUE,
  updated_at = NOW();

INSERT INTO properties (
  id, owner_id, agency_id, title, description, property_type, listing_type,
  commune, address_detail, lat, lng, bedrooms, bathrooms, area_sqm,
  price_usd, price_cdf, amenities, verification_badge, emoji, status, view_count
) VALUES
  ('c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', NULL,
   'Villa F4 — Gombe', 'Belle villa 4 chambres, eau courante, gardien 24h.',
   'villa', 'rent', 'Gombe', 'À 200m de l''Hôtel Memling',
   -4.3044, 15.3217, 4, 2, 180, 1200.00, 3360000.00,
   ARRAY['Eau courante', 'Électricité', 'Gardien 24h', 'Parking'], 'certified', '🏠', 'active', 234),
  ('c0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', NULL,
   'Appart F3 — Ngaliema', 'Appartement moderne vue fleuve.',
   'apartment', 'rent', 'Ngaliema', 'Avenue du Tourisme',
   -4.3850, 15.3380, 3, 2, 120, 650.00, 1820000.00,
   ARRAY['Eau courante', 'Électricité', 'Parking'], 'identity_verified', '🏢', 'active', 89),
  ('c0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', NULL,
   'Maison F5 — Limete', 'Grande maison familiale à vendre.',
   'house', 'sale', 'Limete', 'Avenue de la Paix',
   -4.3500, 15.3100, 5, 3, 250, 85000.00, 238000000.00,
   ARRAY['Eau courante', 'Électricité', 'Jardin'], 'unverified', '🏘', 'active', 45),
  ('c0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000001',
   'Bureau — Centre-ville', 'Bureau commercial Gombe.',
   'office', 'rent', 'Gombe', 'Boulevard du 30 Juin',
   -4.3050, 15.3250, 0, 1, 80, 800.00, 2240000.00,
   ARRAY['Électricité', 'Climatisation', 'Parking'], 'certified', '🏬', 'active', 112),
  ('c0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000007', NULL,
   'Studio — Kalamu', 'Studio meublé proche marché.',
   'apartment', 'rent', 'Kalamu', 'Avenue Kasa-Vubu',
   -4.3400, 15.3000, 1, 1, 35, 250.00, 700000.00,
   ARRAY['Eau courante', 'Électricité'], 'pending', '🛏', 'pending', 12),
  ('c0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000002', NULL,
   'Duplex — Kinshasa/Gombe', 'Duplex standing avec terrasse.',
   'apartment', 'rent', 'Gombe', 'Avenue de la Justice',
   -4.3080, 15.3180, 3, 2, 160, 1500.00, 4200000.00,
   ARRAY['Climatisation', 'Parking', 'Gardien 24h'], 'certified', '🏙', 'active', 67)
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  lat = EXCLUDED.lat,
  lng = EXCLUDED.lng,
  price_usd = EXCLUDED.price_usd,
  status = EXCLUDED.status,
  updated_at = NOW();

-- Optional PostGIS backfill when extension exists
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'postgis') THEN
    UPDATE properties SET location = ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography
    WHERE lat IS NOT NULL AND lng IS NOT NULL;
  END IF;
EXCEPTION WHEN OTHERS THEN
  NULL;
END $$;

INSERT INTO rental_contracts (id, property_id, owner_id, tenant_id, monthly_rent_usd, start_date, status, payment_status) VALUES
  ('e0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004', 1200.00, '2025-09-01', 'active', 'paid'),
  ('e0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000003', 650.00, '2025-10-01', 'active', 'late'),
  ('e0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003', 800.00, '2025-11-01', 'active', 'paid')
ON CONFLICT (id) DO NOTHING;

INSERT INTO escrow_transactions (id, property_id, payer_id, payee_id, amount_usd, amount_cdf, status, current_step, payment_method) VALUES
  ('f0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 1200.00, 3360000.00, 'initiated', 1, NULL),
  ('f0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000006', 800.00, 2240000.00, 'accepted', 2, NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO user_subscriptions (id, user_id, plan_id, status, expires_at, auto_renew, payment_method) VALUES
  ('a1000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000002', 'active', NOW() + INTERVAL '25 days', TRUE, 'serdipay_mock'),
  ('a1000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000006', 'd0000000-0000-4000-8000-000000000004', 'active', NOW() + INTERVAL '60 days', TRUE, 'serdipay_mock'),
  ('a1000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000007', 'd0000000-0000-4000-8000-000000000001', 'trial', NOW() + INTERVAL '7 days', FALSE, 'free')
ON CONFLICT (id) DO NOTHING;

INSERT INTO advertisements (id, title, image_url, link_url, position, status, sort_order, created_by) VALUES
  ('a2000000-0000-4000-8000-000000000001', 'Promo Gombe', 'https://placehold.co/600x200/png', '/search?commune=Gombe', 'home_banner', 'active', 1, 'a0000000-0000-4000-8000-000000000005'),
  ('a2000000-0000-4000-8000-000000000002', 'Agence partenaire', 'https://placehold.co/600x200/png', '/agence', 'home_featured', 'active', 2, 'a0000000-0000-4000-8000-000000000005')
ON CONFLICT (id) DO NOTHING;

INSERT INTO reports (id, reporter_id, property_id, reason, description, status) VALUES
  ('a3000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000003', 'fake_listing', 'Photos potentiellement obsolètes', 'open'),
  ('a3000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000005', 'other', 'Prix suspect', 'investigating')
ON CONFLICT (id) DO NOTHING;

INSERT INTO reviews (reviewer_id, reviewee_id, property_id, rating, comment)
SELECT 'a0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 5, 'Excellent propriétaire, villa conforme à l''annonce.'
WHERE NOT EXISTS (
  SELECT 1 FROM reviews
  WHERE reviewer_id = 'a0000000-0000-4000-8000-000000000003'
    AND property_id = 'c0000000-0000-4000-8000-000000000001'
);

INSERT INTO favorites (user_id, property_id)
SELECT 'a0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000001'
WHERE NOT EXISTS (SELECT 1 FROM favorites WHERE user_id = 'a0000000-0000-4000-8000-000000000003' AND property_id = 'c0000000-0000-4000-8000-000000000001');

INSERT INTO favorites (user_id, property_id)
SELECT 'a0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000002'
WHERE NOT EXISTS (SELECT 1 FROM favorites WHERE user_id = 'a0000000-0000-4000-8000-000000000003' AND property_id = 'c0000000-0000-4000-8000-000000000002');

INSERT INTO favorites (user_id, property_id)
SELECT 'a0000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000006'
WHERE NOT EXISTS (SELECT 1 FROM favorites WHERE user_id = 'a0000000-0000-4000-8000-000000000004' AND property_id = 'c0000000-0000-4000-8000-000000000006');
