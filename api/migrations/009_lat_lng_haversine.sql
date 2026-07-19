-- Dual-host geo: lat/lng for SmarterASP / vanilla Postgres; PostGIS location optional.
ALTER TABLE properties ADD COLUMN IF NOT EXISTS lat DOUBLE PRECISION;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS lng DOUBLE PRECISION;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'postgis') THEN
    UPDATE properties
    SET lat = ST_Y(location::geometry),
        lng = ST_X(location::geometry)
    WHERE (lat IS NULL OR lng IS NULL) AND location IS NOT NULL;
  END IF;
EXCEPTION WHEN OTHERS THEN
  NULL; -- no PostGIS
END $$;

UPDATE properties SET lat = -4.3217 WHERE lat IS NULL;
UPDATE properties SET lng = 15.3075 WHERE lng IS NULL;

ALTER TABLE properties ALTER COLUMN lat SET NOT NULL;
ALTER TABLE properties ALTER COLUMN lng SET NOT NULL;

-- Allow hosts without PostGIS (location may stay null)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'properties' AND column_name = 'location'
  ) THEN
    ALTER TABLE properties ALTER COLUMN location DROP NOT NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_properties_lat_lng ON properties (lat, lng);
