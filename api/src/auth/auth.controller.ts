import { randomInt } from 'crypto';
import {
  Controller, Post, Body, HttpCode, Req, UseGuards,
  UnauthorizedException, BadRequestException, ForbiddenException, ConflictException, ServiceUnavailableException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { AuthGuard, signToken } from './auth.guard';
import { SerdipayService } from '../serdipay/serdipay.service';
import { MailService } from '../mail/mail.service';

type Target = { kind: 'phone'; value: string } | { kind: 'email'; value: string };
type Purpose = 'login' | 'link';

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Accepte { phone } ou { email } (un seul des deux). */
export function parseTarget(body: { phone?: unknown; email?: unknown } | undefined): Target {
  const rawEmail = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const rawPhone = typeof body?.phone === 'string' ? body.phone : '';
  if (rawEmail) {
    if (rawEmail.length > 254 || !EMAIL_RE.test(rawEmail)) throw new BadRequestException('Adresse e-mail invalide');
    return { kind: 'email', value: rawEmail };
  }
  const phone = rawPhone.replace(/[^\d+]/g, '').slice(0, 20);
  if (!phone || phone.length < 9) throw new BadRequestException('Numéro de téléphone invalide');
  return { kind: 'phone', value: phone };
}

const NOT_DELETED = `(to_jsonb(users) ->> 'deleted_at') IS NULL`;
const USER_FIELDS = `id, phone, email, role, to_jsonb(users) ->> 'suspended_at' AS suspended_at`;

function publicUser(u: Record<string, any>) {
  return { id: u.id, phone: u.phone ?? null, email: u.email ?? null, role: u.role };
}

@Controller('auth')
export class AuthController {
  constructor(
    private db: DatabaseService,
    private serdipay: SerdipayService,
    private mail: MailService,
  ) {}

  // ─────────────────────────── Connexion (SMS ou e-mail) ───────────────────────────

  @Post('otp/request')
  @HttpCode(200)
  async requestOtp(@Body() body: { phone?: string; email?: string }) {
    const target = parseTarget(body);

    // Compte de démonstration pour les relecteurs Apple / Google (pas de SMS RDC possible).
    // Actif uniquement si REVIEW_PHONE et REVIEW_OTP (6 chiffres) sont définis : à retirer après validation.
    if (target.kind === 'phone') {
      const reviewPhone = process.env.REVIEW_PHONE?.replace(/[^\d+]/g, '');
      const reviewOtp = process.env.REVIEW_OTP;
      if (reviewPhone && target.value === reviewPhone && reviewOtp && /^\d{6}$/.test(reviewOtp)) {
        await this.storeCode(target, reviewOtp, 'login', null);
        return { message: 'Code OTP envoyé' };
      }
    }

    const code = randomInt(100000, 1000000).toString();
    await this.storeCode(target, code, 'login', null);
    return this.deliver(target, code, 'login');
  }

  @Post('otp/verify')
  @HttpCode(200)
  async verifyOtp(@Body() body: { phone?: string; email?: string; code?: string }) {
    const target = parseTarget(body);
    const code = this.parseCode(body?.code);
    await this.consumeCode(target, code, 'login', null);

    let userResult = await this.findUser(target);
    if (userResult[0]?.suspended_at) {
      throw new ForbiddenException('Compte suspendu — contactez le support KongoImmo');
    }
    let user = userResult[0];
    if (!user) {
      try {
        const inserted = await this.db.query(
          target.kind === 'phone'
            ? `INSERT INTO users (phone, role) VALUES ($1, 'seeker') RETURNING ${USER_FIELDS}`
            : `INSERT INTO users (email, email_verified_at, role) VALUES ($1, NOW(), 'seeker') RETURNING ${USER_FIELDS}`,
          [target.value],
        );
        user = inserted.rows[0];
      } catch (e: any) {
        // Création concurrente du même compte : on relit.
        if (e?.code !== '23505') throw e;
        userResult = await this.findUser(target);
        user = userResult[0];
      }
    }
    const token = signToken({ id: user.id, phone: user.phone, role: user.role });
    return { token, user: publicUser(user) };
  }

  // ─────────────────── Liaison du 2ᵉ identifiant au compte connecté ───────────────────

  /** Envoie un code au téléphone / à l'e-mail à lier au compte connecté. */
  @Post('link/request')
  @UseGuards(AuthGuard)
  @HttpCode(200)
  async requestLink(@Body() body: { phone?: string; email?: string }, @Req() req: any) {
    const target = parseTarget(body);
    const userId = req.user.id as string;
    const owner = (await this.findUser(target))[0];
    if (owner && owner.id === userId) {
      return { message: target.kind === 'phone' ? 'Ce numéro est déjà lié à votre compte' : 'Cette adresse est déjà liée à votre compte', alreadyLinked: true };
    }
    if (owner) throw new ConflictException(this.takenMessage(target));

    const code = randomInt(100000, 1000000).toString();
    await this.storeCode(target, code, 'link', userId);
    return this.deliver(target, code, 'link');
  }

  /** Vérifie le code et lie le téléphone / l'e-mail. Retourne un nouveau jeton. */
  @Post('link/verify')
  @UseGuards(AuthGuard)
  @HttpCode(200)
  async verifyLink(@Body() body: { phone?: string; email?: string; code?: string }, @Req() req: any) {
    const target = parseTarget(body);
    const code = this.parseCode(body?.code);
    const userId = req.user.id as string;
    await this.consumeCode(target, code, 'link', userId);

    const owner = (await this.findUser(target))[0];
    if (owner && owner.id !== userId) throw new ConflictException(this.takenMessage(target));

    let updated;
    try {
      updated = await this.db.query(
        target.kind === 'phone'
          ? `UPDATE users SET phone = $1, updated_at = NOW() WHERE id = $2 RETURNING ${USER_FIELDS}`
          : `UPDATE users SET email = $1, email_verified_at = NOW(), updated_at = NOW() WHERE id = $2 RETURNING ${USER_FIELDS}`,
        [target.value, userId],
      );
    } catch (e: any) {
      if (e?.code === '23505') throw new ConflictException(this.takenMessage(target));
      throw e;
    }
    const user = updated.rows[0];
    const token = signToken({ id: user.id, phone: user.phone, role: user.role });
    return {
      message: target.kind === 'phone' ? 'Numéro de téléphone lié' : 'Adresse e-mail liée',
      token,
      user: publicUser(user),
    };
  }

  // ─────────────────────────────────── Interne ───────────────────────────────────

  private parseCode(raw: unknown): string {
    const code = typeof raw === 'string' ? raw.replace(/\D/g, '').slice(0, 6) : '';
    if (!/^\d{6}$/.test(code)) throw new BadRequestException('Code invalide');
    return code;
  }

  private takenMessage(target: Target): string {
    return target.kind === 'phone'
      ? 'Ce numéro est déjà utilisé par un autre compte'
      : 'Cette adresse e-mail est déjà utilisée par un autre compte';
  }

  private async findUser(target: Target) {
    const res = await this.db.query(
      target.kind === 'phone'
        ? `SELECT ${USER_FIELDS} FROM users WHERE phone = $1 AND ${NOT_DELETED}`
        : `SELECT ${USER_FIELDS} FROM users WHERE lower(email) = $1 AND ${NOT_DELETED}`,
      [target.value],
    );
    return res.rows;
  }

  private async storeCode(target: Target, code: string, purpose: Purpose, userId: string | null) {
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);
    // Un nouveau code annule les précédents pour la même cible et le même usage.
    await this.db.query(
      `UPDATE otp_codes SET used = true
       WHERE used = false AND purpose = $2 AND ${target.kind === 'phone' ? 'phone = $1' : 'lower(email) = $1'}`,
      [target.value, purpose],
    );
    await this.db.query(
      `INSERT INTO otp_codes (${target.kind}, code, expires_at, purpose, user_id) VALUES ($1, $2, $3, $4, $5)`,
      [target.value, code, expiresAt, purpose, userId],
    );
  }

  /**
   * Vérifie le dernier code valide de la cible. Une erreur incrémente le compteur ;
   * au 5ᵉ échec le code est invalidé (il faut en redemander un).
   */
  private async consumeCode(target: Target, code: string, purpose: Purpose, userId: string | null) {
    const res = await this.db.query(
      `SELECT id, code, attempts FROM otp_codes
       WHERE ${target.kind === 'phone' ? 'phone = $1' : 'lower(email) = $1'}
         AND purpose = $2 AND used = false AND expires_at > NOW()
         AND ($3::uuid IS NULL OR user_id = $3::uuid)
       ORDER BY created_at DESC LIMIT 1`,
      [target.value, purpose, userId],
    );
    const row = res.rows[0];
    if (!row) throw new UnauthorizedException('Code invalide ou expiré');
    if (row.code !== code) {
      await this.db.query(
        'UPDATE otp_codes SET attempts = attempts + 1, used = (attempts + 1 >= $2) WHERE id = $1',
        [row.id, MAX_ATTEMPTS],
      );
      throw new UnauthorizedException(
        row.attempts + 1 >= MAX_ATTEMPTS ? 'Trop de tentatives — demandez un nouveau code' : 'Code invalide ou expiré',
      );
    }
    await this.db.query('UPDATE otp_codes SET used = true WHERE id = $1', [row.id]);
  }

  private async deliver(target: Target, code: string, purpose: Purpose) {
    const delivery =
      target.kind === 'phone'
        ? await this.serdipay.sendOtp(target.value, code)
        : await this.mail.sendOtp(target.value, code, purpose);
    const isProd = process.env.NODE_ENV === 'production';
    // Prod : le code n'est JAMAIS renvoyé dans la réponse sauf OTP_MOCK=true explicite
    // (sinon n'importe qui pourrait se connecter sur n'importe quel compte).
    // Si le SMS / l'e-mail n'a pas réellement été envoyé, on échoue proprement.
    const prodUndelivered = isProd && delivery.mock === true && process.env.OTP_MOCK !== 'true';
    if (!delivery.sent || prodUndelivered) {
      throw new ServiceUnavailableException("Impossible d'envoyer le code pour le moment, réessayez");
    }
    // Dev / tests : code renvoyé sauf OTP_MOCK=false.
    const mockMode = isProd
      ? process.env.OTP_MOCK === 'true'
      : process.env.OTP_MOCK !== 'false' || delivery.mock === true;
    return {
      message: target.kind === 'phone' ? 'Code OTP envoyé' : 'Code envoyé par e-mail',
      channel: target.kind,
      ...(mockMode ? { mock: code } : {}),
    };
  }
}
