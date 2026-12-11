import jwt from 'jsonwebtoken';

export interface AuthUser {
  id: string;
  phone: string | null;
  role: string;
}

/** Secret JWT unique (HTTP + WebSocket). En prod : obligatoire via env. */
export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.trim()) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET est obligatoire en production');
  }
  return 'kongoimmo-dev-secret';
}

export function signToken(user: { id: string; phone: string | null; role: string }): string {
  // Session longue : reste connecté jusqu'à déconnexion (réseaux RDC intermittents)
  return jwt.sign(
    { id: user.id, userId: user.id, phone: user.phone, role: user.role },
    getJwtSecret(),
    { expiresIn: '365d' },
  );
}

export function verifyToken(token: string): AuthUser {
  return jwt.verify(token, getJwtSecret()) as AuthUser;
}
