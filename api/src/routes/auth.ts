import { Router, Request, Response } from 'express';
import { query } from '../db';
import { signToken } from '../middleware/auth';
import { validateBody } from '../lib/validation';
import { otpRequestSchema, otpVerifySchema } from '../lib/validation';
import { sanitizePhone, sanitizeOtpCode } from '../lib/sanitize';
import { authLimiter } from '../middleware/rateLimit';

const router = Router();

function generateOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

router.post('/otp/request', authLimiter, validateBody(otpRequestSchema), async (req: Request, res: Response) => {
  const phone = sanitizePhone(req.body.phone);
  if (!phone) {
    res.status(400).json({ error: 'Numéro de téléphone invalide' });
    return;
  }

  const code = generateOtp();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await query(
    'INSERT INTO otp_codes (phone, code, expires_at) VALUES ($1, $2, $3)',
    [phone, code, expiresAt]
  );

  if (process.env.OTP_MOCK !== 'false') {
    console.log(`[OTP MOCK] ${phone} → ${code}`);
  }

  res.json({
    message: 'Code OTP envoyé',
    mock: process.env.OTP_MOCK !== 'false' ? code : undefined,
  });
});

router.post('/otp/verify', authLimiter, validateBody(otpVerifySchema), async (req: Request, res: Response) => {
  const phone = sanitizePhone(req.body.phone);
  const code = sanitizeOtpCode(req.body.code);
  if (!phone || !code) {
    res.status(400).json({ error: 'Téléphone ou code invalide' });
    return;
  }

  const otpResult = await query(
    `SELECT * FROM otp_codes
     WHERE phone = $1 AND code = $2 AND used = false AND expires_at > NOW()
     ORDER BY created_at DESC LIMIT 1`,
    [phone, code]
  );

  if (otpResult.rows.length === 0) {
    res.status(401).json({ error: 'Code OTP invalide ou expiré' });
    return;
  }

  await query('UPDATE otp_codes SET used = true WHERE id = $1', [otpResult.rows[0].id]);

  let userResult = await query('SELECT id, phone, role FROM users WHERE phone = $1', [phone]);

  if (userResult.rows.length === 0) {
    userResult = await query(
      `INSERT INTO users (phone, role) VALUES ($1, 'seeker') RETURNING id, phone, role`,
      [phone]
    );
  }

  const user = userResult.rows[0];
  const token = signToken({ id: user.id, phone: user.phone, role: user.role });

  res.json({ token, user: { id: user.id, phone: user.phone, role: user.role } });
});

export default router;
