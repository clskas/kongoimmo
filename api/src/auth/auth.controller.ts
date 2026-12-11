import { randomInt } from 'crypto';
import { Controller, Post, Body, HttpCode, UnauthorizedException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { signToken } from './auth.guard';
import { SerdipayService } from '../serdipay/serdipay.service';

@Controller('auth')
export class AuthController {
  constructor(
    private db: DatabaseService,
    private serdipay: SerdipayService,
  ) {}

  @Post('otp/request')
  @HttpCode(200)
  async requestOtp(@Body() body: { phone: string }) {
    const phone = body.phone?.replace(/[^\d+]/g, '').slice(0, 20);
    if (!phone || phone.length < 9) {
      throw new BadRequestException('Numéro de téléphone invalide');
    }

    // Compte de démonstration pour les relecteurs Apple / Google (pas de SMS RDC possible).
    // Actif uniquement si REVIEW_PHONE et REVIEW_OTP (6 chiffres) sont définis : à retirer après validation.
    const reviewPhone = process.env.REVIEW_PHONE?.replace(/[^\d+]/g, '');
    const reviewOtp = process.env.REVIEW_OTP;
    const isReviewAccount = !!reviewPhone && phone === reviewPhone && !!reviewOtp && /^\d{6}$/.test(reviewOtp);

    const code = isReviewAccount ? reviewOtp! : randomInt(100000, 1000000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await this.db.query(
      'INSERT INTO otp_codes (phone, code, expires_at) VALUES ($1, $2, $3)',
      [phone, code, expiresAt],
    );

    if (isReviewAccount) return { message: 'Code OTP envoyé' };

    const delivery = await this.serdipay.sendOtp(phone, code);
    // Prod : mock OFF sauf OTP_MOCK=true explicite. Dev : mock ON sauf OTP_MOCK=false.
    const isProd = process.env.NODE_ENV === 'production';
    const mockMode = isProd
      ? process.env.OTP_MOCK === 'true' || delivery.mock === true
      : process.env.OTP_MOCK !== 'false' || delivery.mock === true;
    return {
      message: 'Code OTP envoyé',
      ...(mockMode ? { mock: code } : {}),
    };
  }

  @Post('otp/verify')
  @HttpCode(200)
  async verifyOtp(@Body() body: { phone: string; code: string }) {
    const phone = body.phone?.replace(/[^\d+]/g, '').slice(0, 20);
    const code = body.code?.replace(/\D/g, '').slice(0, 6);
    if (!phone || !code || !/^\d{6}$/.test(code)) {
      throw new BadRequestException('Téléphone ou code invalide');
    }

    const otpResult = await this.db.query(
      `SELECT * FROM otp_codes WHERE phone = $1 AND code = $2 AND used = false AND expires_at > NOW()
       ORDER BY created_at DESC LIMIT 1`,
      [phone, code],
    );
    if (otpResult.rows.length === 0) {
      throw new UnauthorizedException('Code OTP invalide ou expiré');
    }
    await this.db.query('UPDATE otp_codes SET used = true WHERE id = $1', [otpResult.rows[0].id]);

    let userResult = await this.db.query(
      `SELECT id, phone, role, to_jsonb(users) ->> 'suspended_at' AS suspended_at
       FROM users WHERE phone = $1`,
      [phone],
    );
    if (userResult.rows[0]?.suspended_at) {
      throw new ForbiddenException('Compte suspendu — contactez le support KongoImmo');
    }
    if (userResult.rows.length === 0) {
      userResult = await this.db.query(
        `INSERT INTO users (phone, role) VALUES ($1, 'seeker') RETURNING id, phone, role`,
        [phone],
      );
    }
    const user = userResult.rows[0];
    const token = signToken({ id: user.id, phone: user.phone, role: user.role });
    return { token, user: { id: user.id, phone: user.phone, role: user.role } };
  }
}
