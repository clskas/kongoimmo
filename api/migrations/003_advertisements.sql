CREATE TYPE ad_position AS ENUM ('home_banner', 'home_featured', 'sidebar', 'search_banner', 'property_detail');
CREATE TYPE ad_status AS ENUM ('active', 'inactive', 'expired');

CREATE TABLE advertisements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title VARCHAR(255) NOT NULL,
  image_url TEXT NOT NULL,
  link_url TEXT,
  position ad_position NOT NULL DEFAULT 'home_banner',
  status ad_status NOT NULL DEFAULT 'active',
  sort_order INT DEFAULT 0,
  start_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  end_date TIMESTAMPTZ,
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ads_position_status ON advertisements(position, status);
