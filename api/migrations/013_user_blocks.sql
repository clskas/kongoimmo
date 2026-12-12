-- Blocage entre utilisateurs (exigé par Apple, guideline 1.2, pour les contenus publiés par les utilisateurs).
-- Un utilisateur bloqué ne peut plus écrire à celui qui l'a bloqué, ni ouvrir de nouvelle conversation avec lui.
-- Idempotente : peut être rejouée sans erreur.
CREATE TABLE IF NOT EXISTS user_blocks (
  blocker_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (blocker_id, blocked_id),
  CHECK (blocker_id <> blocked_id)
);

CREATE INDEX IF NOT EXISTS idx_user_blocks_blocked ON user_blocks (blocked_id);
