import type { PoolClient } from 'pg';

/**
 * Supprime un compte utilisateur en l'anonymisant.
 *
 * Une suppression SQL directe est impossible (contrats, escrow, avis et messages
 * référencent l'utilisateur sans ON DELETE CASCADE) et ces données doivent être
 * conservées pour des raisons légales / comptables. On efface donc toutes les
 * données personnelles, on archive les annonces et on rend le compte inutilisable.
 *
 * Doit être appelé dans une transaction (BEGIN/COMMIT gérés par l'appelant).
 */
export async function anonymizeUser(client: PoolClient, userId: string): Promise<boolean> {
  const user = await client.query('SELECT id, phone FROM users WHERE id = $1 AND deleted_at IS NULL', [userId]);
  if (user.rows.length === 0) return false;

  await client.query('DELETE FROM otp_codes WHERE phone = $1', [user.rows[0].phone]);
  // Connexion par e-mail (migration 012) : codes et adresse effacés si la colonne existe.
  await client.query('SAVEPOINT anon_email');
  try {
    await client.query(
      `DELETE FROM otp_codes WHERE user_id = $1
         OR lower(email) = (SELECT lower(email) FROM users WHERE id = $1)`,
      [userId],
    );
    // deleted_at posé ici aussi : un compte e-mail seul n'a pas de téléphone (contrainte phone OU email).
    await client.query(
      'UPDATE users SET email = NULL, email_verified_at = NULL, deleted_at = NOW() WHERE id = $1',
      [userId],
    );
    await client.query('RELEASE SAVEPOINT anon_email');
  } catch {
    await client.query('ROLLBACK TO SAVEPOINT anon_email');
  }
  await client.query(
    `UPDATE properties SET status = 'archived', updated_at = NOW()
     WHERE owner_id = $1 AND status IN ('draft', 'active')`,
    [userId],
  );
  // Tables optionnelles selon les migrations appliquées : on ignore celles absentes.
  for (const sql of [
    'DELETE FROM favorites WHERE user_id = $1',
    'DELETE FROM notifications WHERE user_id = $1',
    'DELETE FROM verifications WHERE user_id = $1',
  ]) {
    await client.query('SAVEPOINT anon_step');
    try {
      await client.query(sql, [userId]);
      await client.query('RELEASE SAVEPOINT anon_step');
    } catch {
      await client.query('ROLLBACK TO SAVEPOINT anon_step');
    }
  }

  await client.query(
    `UPDATE users SET
       phone = $2,
       full_name = NULL,
       avatar_initials = NULL,
       role = 'seeker',
       trust_level = '0',
       deleted_at = NOW(),
       updated_at = NOW()
     WHERE id = $1`,
    // Le téléphone est UNIQUE NOT NULL : valeur neutre unique (max 20 caractères).
    [userId, `del-${userId.replace(/-/g, '').slice(0, 16)}`],
  );
  return true;
}
