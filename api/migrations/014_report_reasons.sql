-- L'API accepte les motifs 'scam', 'wrong_info' et 'duplicate' (VALID_REASONS),
-- mais l'enum créé en 001 ne les contenait pas : ces signalements échouaient (500).
-- Idempotente : peut être rejouée sans erreur.
ALTER TYPE report_reason ADD VALUE IF NOT EXISTS 'scam';
ALTER TYPE report_reason ADD VALUE IF NOT EXISTS 'wrong_info';
ALTER TYPE report_reason ADD VALUE IF NOT EXISTS 'duplicate';
