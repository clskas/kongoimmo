-- Données mock complètes pour les tests de l'administration
-- Génère des données réalistes pour toutes les sections admin

-- ============================================================
-- UTILISATEURS (12)
-- ============================================================
INSERT INTO users (id, phone, full_name, role, trust_level, avatar_initials, rating, review_count, created_at) VALUES
  ('a0000000-0000-4000-8000-000000000001', '+243900000001', 'Jean Kabila', 'owner', '2', 'JK', 4.8, 23, '2025-06-01'),
  ('a0000000-0000-4000-8000-000000000002', '+243900000002', 'Marie Ngalula', 'owner', '2', 'MN', 4.5, 12, '2025-06-15'),
  ('a0000000-0000-4000-8000-000000000003', '+243900000003', 'Paul Kasongo', 'seeker', '1', 'PK', 0, 0, '2025-07-01'),
  ('a0000000-0000-4000-8000-000000000004', '+243900000004', 'Anne Mbuyi', 'seeker', '0', 'AM', 0, 0, '2025-07-10'),
  ('a0000000-0000-4000-8000-000000000005', '+243900000005', 'Admin KongoImmo', 'admin', '3', 'AD', 5.0, 0, '2025-01-01'),
  ('a0000000-0000-4000-8000-000000000006', '+243900000006', 'Immo Congo SARL', 'agency', '3', 'IC', 4.9, 87, '2025-01-15'),
  ('a0000000-0000-4000-8000-000000000007', '+243900000007', 'David Lumumba', 'owner', '1', 'DL', 4.2, 5, '2025-08-01'),
  ('a0000000-0000-4000-8000-000000000008', '+243900000008', 'Grace Kabongo', 'seeker', '0', 'GK', 0, 0, '2025-09-01'),
  ('a0000000-0000-4000-8000-000000000009', '+243900000009', 'Hélène Tshibola', 'owner', '2', 'HT', 4.6, 18, '2025-05-01'),
  ('a0000000-0000-4000-8000-000000000010', '+243900000010', 'Herman Badibanga', 'seeker', '1', 'HB', 3.8, 2, '2025-10-01'),
  ('a0000000-0000-4000-8000-000000000011', '+243900000011', 'Agence KATANGA', 'agency', '2', 'AK', 4.3, 34, '2025-03-01'),
  ('a0000000-0000-4000-8000-000000000012', '+243900000012', 'Modérateur Test', 'admin', '3', 'MT', 5.0, 0, '2025-02-01');

-- ============================================================
-- AGENCES
-- ============================================================
INSERT INTO agency_profiles (id, user_id, company_name, license_number, partner_tier, portfolio_count, monthly_transactions, monthly_revenue_usd, client_rating, partner_since) VALUES
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000006', 'Immo Congo SARL', 'AG-KIN-2025-0042', 'gold', 47, 12, 8400.00, 4.9, '2025-01-15'),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000011', 'Agence KATANGA', 'AG-KIN-2025-0091', 'silver', 23, 5, 3200.00, 4.3, '2025-03-01');

-- ============================================================
-- TAUX DE CHANGE
-- ============================================================
INSERT INTO exchange_rates (rate) VALUES (2800.00);

-- ============================================================
-- BIENS (8)
-- ============================================================
INSERT INTO properties (id, owner_id, agency_id, title, description, property_type, listing_type, commune, address_detail, location, bedrooms, bathrooms, area_sqm, price_usd, price_cdf, amenities, verification_badge, status, emoji, created_at) VALUES
  ('c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', NULL,
   'Villa F4 — Gombe', 'Belle villa de 4 chambres avec eau courante, électricité et gardien 24h. Quartier calme et sécurisé.',
   'villa', 'rent', 'Gombe', 'À 200m de l''Hôtel Memling',
   ST_SetSRID(ST_MakePoint(15.3217, -4.3044), 4326)::geography,
   4, 2, 180, 1200.00, 3360000.00,
   ARRAY['Eau courante', 'Électricité', 'Gardien 24h', 'Parking'],
   'certified', 'active', '🏠', '2025-06-01'),

  ('c0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', NULL,
   'Appart F3 — Ngaliema', 'Appartement moderne de 3 chambres avec vue sur le fleuve. Cuisine équipée.',
   'apartment', 'rent', 'Ngaliema', 'Avenue du Tourisme',
   ST_SetSRID(ST_MakePoint(15.3380, -4.3850), 4326)::geography,
   3, 2, 120, 650.00, 1820000.00,
   ARRAY['Eau courante', 'Électricité', 'Parking', 'Vue fleuve'],
   'identity_verified', 'active', '🏢', '2025-06-15'),

  ('c0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', NULL,
   'Maison F5 — Limete', 'Grande maison familiale de 5 chambres à vendre. Terrain de 500m² avec jardin.',
   'house', 'sale', 'Limete', 'Avenue de la Paix',
   ST_SetSRID(ST_MakePoint(15.3100, -4.3500), 4326)::geography,
   5, 3, 250, 85000.00, 238000000.00,
   ARRAY['Eau courante', 'Électricité', 'Jardin', 'Garage'],
   'unverified', 'active', '🏘', '2025-07-01'),

  ('c0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000001',
   'Bureau — Centre-ville', 'Bureau commercial au centre-ville de Gombe. Idéal pour PME.',
   'office', 'rent', 'Gombe', 'Boulevard du 30 Juin',
   ST_SetSRID(ST_MakePoint(15.3250, -4.3050), 4326)::geography,
   0, 1, 80, 800.00, 2240000.00,
   ARRAY['Électricité', 'Climatisation', 'Parking', 'Internet'],
   'certified', 'active', '🏬', '2025-07-15'),

  ('c0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000007', NULL,
   'Studio — Kasa-Vubu', 'Studio meublé dans quartier animé. Proche des transports.',
   'apartment', 'rent', 'Kasa-Vubu', 'Avenue Kalemie',
   ST_SetSRID(ST_MakePoint(15.2980, -4.3280), 4326)::geography,
   1, 1, 35, 300.00, 840000.00,
   ARRAY['Électricité', 'Meublé'],
   'unverified', 'active', '🛋', '2025-08-01'),

  ('c0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000009', NULL,
   'Villa F6 — Bandalungwa', 'Très grande villa avec piscine et jardin paysager. Prestige.',
   'villa', 'rent', 'Bandalungwa', 'Avenue de l''Université',
   ST_SetSRID(ST_MakePoint(15.2780, -4.3400), 4326)::geography,
   6, 4, 350, 2500.00, 7000000.00,
   ARRAY['Eau courante', 'Électricité', 'Piscine', 'Jardin', 'Gardien 24h', 'Parking', 'Climatisation'],
   'certified', 'active', '🏡', '2025-09-01'),

  ('c0000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000002', NULL,
   'Terrain — Mont-Ngafula', 'Terrain constructible de 800m². Titre foncier disponible.',
   'land', 'sale', 'Mont-Ngafula', 'Route de Matadi',
   ST_SetSRID(ST_MakePoint(15.2580, -4.4200), 4326)::geography,
   0, 0, 800, 45000.00, 126000000.00,
   ARRAY['Titre foncier'],
   'unverified', 'archived', '🌿', '2025-10-01'),

  ('c0000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000001', NULL,
   'Appart F2 — Gombe', 'Appartement 2 chambres rénové, vue partielle sur le fleuve.',
   'apartment', 'rent', 'Gombe', 'Avenue des Aviateurs',
   ST_SetSRID(ST_MakePoint(15.3150, -4.3100), 4326)::geography,
   2, 1, 65, 450.00, 1260000.00,
   ARRAY['Eau courante', 'Électricité', 'Parking'],
   'pending', 'active', '🏢', '2025-11-01');

-- ============================================================
-- HISTORIQUE DES PRIX
-- ============================================================
INSERT INTO price_history (property_id, price_usd, price_cdf, changed_by, reason, created_at) VALUES
  ('c0000000-0000-4000-8000-000000000001', 1200.00, 3360000.00, 'a0000000-0000-4000-8000-000000000001', 'creation', '2025-06-01'),
  ('c0000000-0000-4000-8000-000000000001', 1100.00, 3080000.00, 'a0000000-0000-4000-8000-000000000001', 'adjustment', '2025-08-01'),
  ('c0000000-0000-4000-8000-000000000001', 1200.00, 3360000.00, 'a0000000-0000-4000-8000-000000000001', 'update', '2026-01-01'),
  ('c0000000-0000-4000-8000-000000000002', 650.00, 1820000.00, 'a0000000-0000-4000-8000-000000000002', 'creation', '2025-06-15'),
  ('c0000000-0000-4000-8000-000000000003', 85000.00, 238000000.00, 'a0000000-0000-4000-8000-000000000001', 'creation', '2025-07-01'),
  ('c0000000-0000-4000-8000-000000000006', 2500.00, 7000000.00, 'a0000000-0000-4000-8000-000000000009', 'creation', '2025-09-01');

-- ============================================================
-- CONTRATS DE LOCATION
-- ============================================================
INSERT INTO rental_contracts (property_id, owner_id, tenant_id, monthly_rent_usd, start_date, end_date, status, payment_status) VALUES
  ('c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004', 1200.00, '2025-09-01', '2026-08-31', 'active', 'paid'),
  ('c0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000003', 650.00, '2025-10-01', '2026-09-30', 'active', 'late'),
  ('c0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000008', 300.00, '2025-11-01', '2026-10-31', 'active', 'pending');

-- ============================================================
-- VÉRIFICATIONS (en attente + historiques)
-- ============================================================
INSERT INTO verifications (id, user_id, property_id, type, document_url, status, notes, created_at, reviewed_at) VALUES
  ('d0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'property_title', 'https://example.com/docs/titre1.pdf', 'approved', 'Titre foncier valide', '2025-06-01', '2025-06-02'),
  ('d0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000002', 'property_title', 'https://example.com/docs/titre2.pdf', 'approved', 'Document conforme', '2025-06-15', '2025-06-16'),
  ('d0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000007', 'c0000000-0000-4000-8000-000000000005', 'property_title', 'https://example.com/docs/titre5.pdf', 'pending', NULL, '2025-08-01', NULL),
  ('d0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000003', NULL, 'identity', 'https://example.com/docs/carte3.pdf', 'pending', NULL, '2025-07-01', NULL),
  ('d0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000010', NULL, 'identity', 'https://example.com/docs/carte10.pdf', 'pending', NULL, '2025-10-01', NULL),
  ('d0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000008', NULL, 'identity', 'https://example.com/docs/carte8.pdf', 'rejected', 'Document illisible, veuillez recommencer', '2025-09-01', '2025-09-02'),
  ('d0000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000007', NULL, 'identity', 'https://example.com/docs/carte7.pdf', 'pending', NULL, '2025-08-01', NULL);

-- ============================================================
-- SIGNALEMENTS
-- ============================================================
INSERT INTO reports (id, reporter_id, property_id, reason, description, status, created_at) VALUES
  ('e0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000001', 'fake_listing', 'Le nombre de chambres indiqué ne correspond pas à la réalité.', 'open', '2026-06-01'),
  ('e0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000002', 'fraud', 'Le propriétaire ne répond plus après le dépôt de garantie.', 'investigating', '2026-06-10'),
  ('e0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000008', 'c0000000-0000-4000-8000-000000000005', 'fraud', 'Cette annonce semble être une arnaque. Photos volées sur un autre site.', 'open', '2026-07-01'),
  ('e0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000010', 'c0000000-0000-4000-8000-000000000003', 'other', 'Le prix est bien supérieur au prix du marché pour ce type de bien.', 'resolved', '2026-05-01'),
  ('e0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000003', NULL, 'other', 'Cet utilisateur a créé plusieurs comptes.', 'dismissed', '2026-04-01'),
  ('e0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000006', 'harassment', 'La villa est utilisée pour des fêtes bruyantes tard le soir.', 'open', '2026-07-05');

-- ============================================================
-- PUBLICITÉS
-- ============================================================
INSERT INTO advertisements (id, title, image_url, link_url, position, status, sort_order, start_date, end_date, created_by, created_at) VALUES
  ('f0000000-0000-4000-8000-000000000001', 'Découvrez Kintambo Magnificat', 'https://via.placeholder.com/800x200?text=Kintambo', 'https://example.com/kintambo', 'home_banner', 'active', 1, '2026-01-01', '2026-12-31', 'a0000000-0000-4000-8000-000000000005', '2026-01-01'),
  ('f0000000-0000-4000-8000-000000000002', 'Nouveaux lots à Kingabwa', 'https://via.placeholder.com/800x200?text=Kingabwa', 'https://example.com/kingabwa', 'home_banner', 'active', 2, '2026-03-01', '2026-12-31', 'a0000000-0000-4000-8000-000000000005', '2026-03-01'),
  ('f0000000-0000-4000-8000-000000000003', 'Agence KATANGA — Promotion !', 'https://via.placeholder.com/400x200?text=Katanga', NULL, 'home_featured', 'active', 1, '2026-06-01', '2026-09-30', 'a0000000-0000-4000-8000-000000000005', '2026-06-01'),
  ('f0000000-0000-4000-8000-000000000004', 'Crédit immobilier Banque Commerciale', 'https://via.placeholder.com/800x100?text=Credit', 'https://example.com/credit', 'search_banner', 'active', 1, '2026-01-01', '2026-12-31', 'a0000000-0000-4000-8000-000000000005', '2026-01-01'),
  ('f0000000-0000-4000-8000-000000000005', 'Maison à vendre — Limete', 'https://via.placeholder.com/160x100?text=Limetevente', NULL, 'sidebar', 'active', 1, '2026-06-01', '2026-12-31', 'a0000000-0000-4000-8000-000000000005', '2026-06-01'),
  ('f0000000-0000-4000-8000-000000000006', 'Villa F6 — Bandalungwa', 'https://via.placeholder.com/300x160?text=F6Bandal', NULL, 'property_detail', 'active', 1, '2026-06-01', '2026-12-31', 'a0000000-0000-4000-8000-000000000005', '2026-06-01'),
  ('f0000000-0000-4000-8000-000000000007', 'Ancienne campagne 2025', 'https://via.placeholder.com/800x200?text=OldCampaign', NULL, 'home_banner', 'expired', 3, '2025-01-01', '2025-12-31', 'a0000000-0000-4000-8000-000000000005', '2025-01-01'),
  ('f0000000-0000-4000-8000-000000000008', 'Bannière inactive', 'https://via.placeholder.com/800x200?text=Inactive', NULL, 'home_banner', 'inactive', 0, '2026-01-01', '2026-12-31', 'a0000000-0000-4000-8000-000000000005', '2026-01-01');

-- ============================================================
-- VISITES — Créneaux
-- ============================================================
INSERT INTO visit_slots (id, property_id, owner_id, date, start_time, end_time, max_visitors) VALUES
  ('00000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', '2026-07-15', '09:00', '11:00', 2),
  ('00000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', '2026-07-15', '14:00', '16:00', 2),
  ('00000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', '2026-07-16', '10:00', '12:00', 1),
  ('00000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000009', '2026-07-17', '15:00', '17:00', 3);

INSERT INTO visit_bookings (slot_id, visitor_id, status, message, created_at) VALUES
  ('00000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003', 'accepted', 'Intéressé par la villa', '2026-07-10'),
  ('00000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000004', 'pending', 'Je viendrai avec ma famille', '2026-07-11');

-- ============================================================
-- DOCUMENTS (coffre-fort)
-- ============================================================
INSERT INTO documents (id, user_id, title, doc_type, file_url, notes, created_at) VALUES
  ('00000000-0000-4000-8000-000000000010', 'a0000000-0000-4000-8000-000000000003', 'Carte d''identité', 'identity', 'https://example.com/docs/ci_paul.pdf', 'CNI recto-verso', '2026-06-01'),
  ('00000000-0000-4000-8000-000000000011', 'a0000000-0000-4000-8000-000000000003', 'Contrat de location villa', 'contract', 'https://example.com/docs/contrat_villa.pdf', 'Signé le 01/09/2025', '2026-06-01'),
  ('00000000-0000-4000-8000-000000000012', 'a0000000-0000-4000-8000-000000000001', 'Titre foncier villa Gombe', 'title_deed', 'https://example.com/docs/titre_gombe.pdf', 'Parcelle 123/A', '2026-05-01'),
  ('00000000-0000-4000-8000-000000000013', 'a0000000-0000-4000-8000-000000000008', 'Carte d''étudiant', 'identity', 'https://example.com/docs/carte_etudiant.pdf', 'UNIKIN 2025-2026', '2026-07-01');

-- ============================================================
-- QUITTANCES DE LOYER
-- ============================================================
INSERT INTO receipts (id, contract_id, month, amount_usd, amount_cdf, payment_date) VALUES
  ('00000000-0000-4000-8000-000000000020', (SELECT id FROM rental_contracts WHERE property_id = 'c0000000-0000-4000-8000-000000000001' LIMIT 1), '2026-06-01', 1200.00, 3360000.00, '2026-06-01'),
  ('00000000-0000-4000-8000-000000000021', (SELECT id FROM rental_contracts WHERE property_id = 'c0000000-0000-4000-8000-000000000001' LIMIT 1), '2026-07-01', 1200.00, 3360000.00, '2026-07-01'),
  ('00000000-0000-4000-8000-000000000022', (SELECT id FROM rental_contracts WHERE property_id = 'c0000000-0000-4000-8000-000000000002' LIMIT 1), '2026-06-01', 650.00, 1820000.00, '2026-06-01');

-- ============================================================
-- INFORMATIONS COMMUNES (5 communes de Kinshasa)
-- ============================================================
-- commune_info already seeded by schema.sql, nothing to add here
