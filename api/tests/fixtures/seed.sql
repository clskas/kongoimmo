-- Données minimales pour les tests de régression API

INSERT INTO users (id, phone, full_name, role, trust_level, avatar_initials, rating, review_count) VALUES
  ('a0000000-0000-4000-8000-000000000001', '+243900000001', 'Jean Kabila', 'owner', '2', 'JK', 4.8, 23),
  ('a0000000-0000-4000-8000-000000000002', '+243900000002', 'Marie Ngalula', 'owner', '2', 'MN', 4.5, 12),
  ('a0000000-0000-4000-8000-000000000003', '+243900000003', 'Paul Kasongo', 'seeker', '1', 'PK', 0, 0),
  ('a0000000-0000-4000-8000-000000000004', '+243900000004', 'Anne Mbuyi', 'seeker', '0', 'AM', 0, 0),
  ('a0000000-0000-4000-8000-000000000005', '+243900000005', 'Admin KongoImmo', 'admin', '3', 'AD', 5.0, 0),
  ('a0000000-0000-4000-8000-000000000006', '+243900000006', 'Immo Congo SARL', 'agency', '3', 'IC', 4.9, 87);

INSERT INTO agency_profiles (id, user_id, company_name, license_number, partner_tier, portfolio_count, monthly_transactions, monthly_revenue_usd, client_rating, partner_since) VALUES
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000006', 'Immo Congo SARL', 'AG-KIN-2025-0042', 'gold', 47, 12, 8400.00, 4.9, '2025-01-15');

INSERT INTO exchange_rates (rate) VALUES (2800.00);

INSERT INTO properties (id, owner_id, agency_id, title, description, property_type, listing_type, commune, address_detail, location, bedrooms, bathrooms, area_sqm, price_usd, price_cdf, amenities, verification_badge, emoji) VALUES
  ('c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', NULL,
   'Villa F4 — Gombe',
   'Belle villa de 4 chambres avec eau courante.',
   'villa', 'rent', 'Gombe', 'À 200m de l''Hôtel Memling',
   ST_SetSRID(ST_MakePoint(-4.3217, -4.3044), 4326)::geography,
   4, 2, 180, 1200.00, 3360000.00,
   ARRAY['Eau courante', 'Électricité', 'Gardien 24h', 'Parking'],
   'certified', '🏠'),

  ('c0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', NULL,
   'Appart F3 — Ngaliema',
   'Appartement moderne de 3 chambres.',
   'apartment', 'rent', 'Ngaliema', 'Avenue du Tourisme',
   ST_SetSRID(ST_MakePoint(-4.3380, -4.3850), 4326)::geography,
   3, 2, 120, 650.00, 1820000.00,
   ARRAY['Eau courante', 'Électricité', 'Parking'],
   'identity_verified', '🏢'),

  ('c0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', NULL,
   'Maison F5 — Limete',
   'Grande maison familiale de 5 chambres à vendre.',
   'house', 'sale', 'Limete', 'Avenue de la Paix',
   ST_SetSRID(ST_MakePoint(-4.3100, -4.3500), 4326)::geography,
   5, 3, 250, 85000.00, 238000000.00,
   ARRAY['Eau courante', 'Électricité', 'Jardin'],
   'unverified', '🏘'),

  ('c0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000001',
   'Bureau — Centre-ville',
   'Bureau commercial au centre-ville de Gombe.',
   'office', 'rent', 'Gombe', 'Boulevard du 30 Juin',
   ST_SetSRID(ST_MakePoint(-4.3250, -4.3050), 4326)::geography,
   0, 1, 80, 800.00, 2240000.00,
   ARRAY['Électricité', 'Climatisation', 'Parking'],
   'certified', '🏬');

INSERT INTO rental_contracts (property_id, owner_id, tenant_id, monthly_rent_usd, start_date, status, payment_status) VALUES
  ('c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004', 1200.00, '2025-09-01', 'active', 'paid'),
  ('c0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000003', 650.00, '2025-10-01', 'active', 'late');
