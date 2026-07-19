-- Vidéos + photos de biens (maisons, parcelles, etc.)
ALTER TABLE property_images
  ADD COLUMN IF NOT EXISTS media_type TEXT NOT NULL DEFAULT 'image',
  ADD COLUMN IF NOT EXISTS mime_type TEXT,
  ADD COLUMN IF NOT EXISTS duration_seconds INT,
  ADD COLUMN IF NOT EXISTS file_size_bytes BIGINT,
  ADD COLUMN IF NOT EXISTS thumbnail_url TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'property_images_media_type_check'
  ) THEN
    ALTER TABLE property_images
      ADD CONSTRAINT property_images_media_type_check
      CHECK (media_type IN ('image', 'video'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_property_images_media_type
  ON property_images (property_id, media_type);
