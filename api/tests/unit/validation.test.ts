import { otpRequestSchema, otpVerifySchema, paginationSchema } from '../../src/lib/validation';
import { sanitizePhone, sanitizeOtpCode } from '../../src/lib/sanitize';

describe('validation (unit)', () => {
  it('accepte une demande OTP valide', () => {
    const r = otpRequestSchema.safeParse({ phone: '+243900000099' });
    expect(r.success).toBe(true);
  });

  it('rejette un code OTP invalide', () => {
    const r = otpVerifySchema.safeParse({ phone: '+243900000099', code: 'abc' });
    expect(r.success).toBe(false);
  });

  it('applique les défauts de pagination', () => {
    const r = paginationSchema.parse({});
    expect(r.page).toBe(1);
    expect(r.limit).toBe(20);
  });
});

describe('sanitize (unit)', () => {
  it('nettoie un numéro de téléphone', () => {
    expect(sanitizePhone('+243 900 000 099')).toBe('+243900000099');
  });

  it('rejette un OTP non numérique', () => {
    expect(sanitizeOtpCode('12ab56')).toBeUndefined();
  });
});
