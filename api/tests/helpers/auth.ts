import request from 'supertest';
import type { Server } from 'http';
import { signToken } from '../../src/auth/auth.guard';
import { SEED } from './constants';

export async function loginViaOtp(
  app: Server,
  phone: string
): Promise<{ token: string; user: { id: string; phone: string; role: string } }> {
  const otpRes = await request(app)
    .post('/auth/otp/request')
    .send({ phone })
    .expect(200);

  const code = otpRes.body.mock as string;
  if (!code) {
    throw new Error('OTP mock non retourné — vérifier OTP_MOCK=true');
  }

  const verifyRes = await request(app)
    .post('/auth/otp/verify')
    .send({ phone, code })
    .expect(200);

  return verifyRes.body;
}

export function tokenForSeedUser(role: 'owner' | 'seeker' | 'agency' | 'admin'): string {
  const map = {
    owner: { id: SEED.ownerId, phone: SEED.ownerPhone, role: 'owner' },
    seeker: { id: SEED.seekerId, phone: SEED.seekerPhone, role: 'seeker' },
    agency: { id: SEED.agencyId, phone: SEED.agencyPhone, role: 'agency' },
    admin: { id: SEED.adminId, phone: SEED.adminPhone, role: 'admin' },
  };
  return signToken(map[role]);
}

export function authHeader(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}
