-- Nouveautés KongoImmo v2 : visites, documents, historique prix, infos quartier

CREATE TABLE IF NOT EXISTS visit_slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  max_visitors INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS visit_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slot_id UUID NOT NULL REFERENCES visit_slots(id) ON DELETE CASCADE,
  visitor_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','completed','cancelled')),
  message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(slot_id, visitor_id)
);

CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
  title VARCHAR(255) NOT NULL,
  doc_type VARCHAR(50) NOT NULL DEFAULT 'other' CHECK (doc_type IN ('title_deed','identity','contract','receipt','invoice','other')),
  file_url TEXT NOT NULL,
  file_size INTEGER,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS price_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  price_usd DECIMAL(12,2) NOT NULL,
  price_cdf DECIMAL(15,2),
  changed_by UUID REFERENCES users(id),
  reason VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS commune_info (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  commune VARCHAR(100) UNIQUE NOT NULL,
  description TEXT,
  schools TEXT,
  hospitals TEXT,
  markets TEXT,
  security TEXT,
  transport TEXT,
  banks TEXT,
  latitude DECIMAL(10,7),
  longitude DECIMAL(10,7),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id UUID NOT NULL REFERENCES rental_contracts(id) ON DELETE CASCADE,
  month DATE NOT NULL,
  amount_usd DECIMAL(12,2) NOT NULL,
  amount_cdf DECIMAL(15,2),
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_method VARCHAR(50) DEFAULT 'mobile_money',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(contract_id, month)
);

CREATE INDEX IF NOT EXISTS idx_visit_slots_property ON visit_slots(property_id, date);
CREATE INDEX IF NOT EXISTS idx_visit_bookings_visitor ON visit_bookings(visitor_id);
CREATE INDEX IF NOT EXISTS idx_documents_user ON documents(user_id);
CREATE INDEX IF NOT EXISTS idx_price_history_property ON price_history(property_id, created_at DESC);

INSERT INTO commune_info (commune, description, schools, hospitals, markets, security, transport, banks, latitude, longitude) VALUES
  ('Gombe', 'Centre des affaires et quartier diplomatique de Kinshasa.', 
   'Lycée Bosangani, Lycée Prince de Liège, École Belge de Kinshasa',
   'Clinique Ngaliema, Hôpital du Cinquantenaire, Clinique Kinoise',
   'Marché de la Gombe, Marché Somba Zikida',
   'Sécurisé, présence policière permanente, quartier surveillé',
   'Bus, taxis, arrêts sur boulevard du 30 Juin',
   'Rawbank, BCDC, EquityBCDC, Stanbic, Ecobank',
   -4.3044, 15.3217),
  ('Limete', 'Quartier résidentiel et industriel, populaire pour les familles.',
   'Institut Limete, Complexe Scolaire Limete, Lycée Mokengeli',
   'Hôpital Saint-Joseph, Centre Médical Limete',
   'Grand Marché de Limete, Marché de la Liberté',
   'Sécurité moyenne, vigilance recommandée la nuit',
   'Bus, taxis, arrêts avenue Lumumba',
   'Rawbank, BCDC, TMB',
   -4.3300, 15.3300),
  ('Ngaliema', 'Quartier résidentiel huppé avec vue sur le fleuve Congo.',
   'Lycée Français René Descartes, École Saint-Joseph, Institut de Ngaliema',
   'Clinique Ngaliema, Hôpital Général de Ngaliema, CMK',
   'Marché de Ngaliema, Marché du College',
   'Quartier sécurisé, présence policière',
   'Bus, taxis, embarcations fluviales',
   'Rawbank, BCDC, EquityBCDC',
   -4.3380, 15.3200),
  ('Kasa-Vubu', 'Quartier central animé, connu pour son marché.',
   'Institut Kasa-Vubu, Lycée Matonge',
   'Hôpital Kasa-Vubu, Centre Médical Matonge',
   'Marché Central de Kinshasa, Marché Matonge',
   'Surveillance modérée, prudent la nuit',
   'Bus, taxis, arrêts avenue Kasa-Vubu',
   'Rawbank, TMB',
   -4.3150, 15.3100),
  ('Bandalungwa', 'Quartier résidentiel calme en plein essor.',
   'Institut Bandal, Lycée Bandalungwa',
   'Clinique Bandal, Hôpital Saint-Luc',
   'Marché de Bandal',
   'Quartier calme, sécurité satisfaisante',
   'Bus, taxis le long des artères principales',
   'Rawbank, BCDC',
   -4.3450, 15.2900)
ON CONFLICT (commune) DO NOTHING;
