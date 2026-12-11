-- Connexion par e-mail (en plus du SMS) et liaison téléphone ↔ e-mail sur un même compte.
-- Idempotente : peut être rejouée sans erreur.

-- Un compte peut désormais n'avoir qu'une adresse e-mail (le téléphone se lie plus tard).
ALTER TABLE users ALTER COLUMN phone DROP NOT NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS email VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ;
-- Unicité insensible à la casse (les e-mails sont stockés en minuscules par l'API).
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_unique ON users (lower(email)) WHERE email IS NOT NULL;

DO $$ BEGIN
  ALTER TABLE users ADD CONSTRAINT users_phone_or_email
    CHECK (phone IS NOT NULL OR email IS NOT NULL OR deleted_at IS NOT NULL);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Codes à usage unique : envoyés par SMS (phone) ou par e-mail (email).
ALTER TABLE otp_codes ALTER COLUMN phone DROP NOT NULL;
ALTER TABLE otp_codes ADD COLUMN IF NOT EXISTS email VARCHAR(255);
-- login = connexion / création ; link = liaison au compte connecté (user_id)
ALTER TABLE otp_codes ADD COLUMN IF NOT EXISTS purpose VARCHAR(10) NOT NULL DEFAULT 'login';
ALTER TABLE otp_codes ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE CASCADE;
-- Tentatives erronées : le code est invalidé après 5 essais (anti force brute)
ALTER TABLE otp_codes ADD COLUMN IF NOT EXISTS attempts INT NOT NULL DEFAULT 0;

DO $$ BEGIN
  ALTER TABLE otp_codes ADD CONSTRAINT otp_codes_target
    CHECK (phone IS NOT NULL OR email IS NOT NULL);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS idx_otp_email ON otp_codes (lower(email), expires_at) WHERE email IS NOT NULL;
