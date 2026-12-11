import {
  Controller, Get, Put, Post, Delete, Param, Body, Query, Req, UseGuards, HttpCode,
  NotFoundException, BadRequestException, InternalServerErrorException,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { anonymizeUser } from '../users/account-deletion';
import { AdminGuard } from '../auth/roles.guard';
import { DatabaseService } from '../database/database.service';

const ROLES = ['seeker', 'owner', 'agency', 'admin'];
const TRUST_LEVELS = ['0', '1', '2', '3'];
const PROPERTY_STATUSES = ['draft', 'active', 'rented', 'sold', 'archived', 'pending'];
const BADGES = ['certified', 'identity_verified', 'pending', 'unverified', 'partner'];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function assertUuid(id: string) {
  if (!UUID_RE.test(id)) throw new BadRequestException('Identifiant invalide');
}

function pageParams(limit?: string, offset?: string) {
  const l = Math.min(Math.max(parseInt(limit || '200', 10) || 200, 1), 500);
  const o = Math.max(parseInt(offset || '0', 10) || 0, 0);
  return { limit: l, offset: o };
}

@Controller('admin')
@UseGuards(AuthGuard, AdminGuard)
export class AdminController {
  constructor(private db: DatabaseService) {}

  /** Journal d'audit : ne doit jamais faire échouer l'action elle-même. */
  private async audit(req: any, action: string, targetType: string, targetId: string | null, details?: unknown) {
    try {
      await this.db.query(
        `INSERT INTO admin_audit_log (admin_id, action, target_type, target_id, details)
         VALUES ($1, $2, $3, $4, $5)`,
        [req.user?.id ?? null, action, targetType, targetId, details ? JSON.stringify(details) : null],
      );
    } catch (e) {
      console.error('[admin-audit] écriture impossible:', (e as Error).message);
    }
  }

  @Get('stats')
  async getStats() {
    try {
      const [users, props, verifs, reports, ads, contracts] = await Promise.all([
        this.db.query('SELECT COUNT(*)::int AS count FROM users'),
        this.db.query('SELECT COUNT(*)::int AS count FROM properties'),
        this.db.query("SELECT COUNT(*)::int AS count FROM verifications WHERE status = 'pending'"),
        this.db.query("SELECT COUNT(*)::int AS count FROM reports WHERE status IN ('open','investigating')"),
        this.db.query("SELECT COUNT(*)::int AS count FROM advertisements WHERE status = 'active'"),
        this.db.query("SELECT COUNT(*)::int AS count FROM rental_contracts WHERE status = 'active'"),
      ]);
      return {
        users: users.rows[0]?.count ?? 0,
        properties: props.rows[0]?.count ?? 0,
        pendingVerifications: verifs.rows[0]?.count ?? 0,
        openReports: reports.rows[0]?.count ?? 0,
        activeAds: ads.rows[0]?.count ?? 0,
        activeContracts: contracts.rows[0]?.count ?? 0,
      };
    } catch (e) {
      throw new InternalServerErrorException('Erreur lors du chargement des statistiques');
    }
  }

  @Get('users')
  async getUsers(@Query('q') q?: string, @Query('limit') limit?: string, @Query('offset') offset?: string) {
    try {
      const { limit: l, offset: o } = pageParams(limit, offset);
      const search = q?.trim() ? `%${q.trim().slice(0, 100)}%` : null;
      const result = await this.db.query(
        `SELECT id, phone, email, full_name, role, trust_level, rating, review_count, created_at,
                to_jsonb(users) ->> 'suspended_at' AS suspended_at,
                to_jsonb(users) ->> 'suspension_reason' AS suspension_reason
         FROM users
         WHERE (to_jsonb(users) ->> 'deleted_at') IS NULL
           AND ($1::text IS NULL OR phone ILIKE $1 OR full_name ILIKE $1 OR email ILIKE $1)
         ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
        [search, l, o],
      );
      return result.rows;
    } catch (e) {
      throw new InternalServerErrorException('Erreur lors du chargement des utilisateurs');
    }
  }

  @Put('users/:id')
  async updateUser(@Param('id') id: string, @Body() body: any, @Req() req: any) {
    assertUuid(id);
    const { role, trustLevel, fullName } = body ?? {};
    if (role !== undefined && !ROLES.includes(role)) throw new BadRequestException('Rôle invalide');
    if (trustLevel !== undefined && !TRUST_LEVELS.includes(String(trustLevel))) {
      throw new BadRequestException('Niveau de confiance invalide (0 à 3)');
    }
    if (fullName !== undefined && (typeof fullName !== 'string' || fullName.length > 255)) {
      throw new BadRequestException('Nom invalide');
    }
    if (id === req.user.id && role !== undefined && role !== 'admin') {
      throw new BadRequestException('Vous ne pouvez pas retirer votre propre rôle administrateur');
    }
    try {
      const result = await this.db.query(
        `UPDATE users SET role = COALESCE($1, role), trust_level = COALESCE($2, trust_level),
          full_name = COALESCE($3, full_name), updated_at = NOW()
         WHERE id = $4 RETURNING id, phone, full_name, role, trust_level`,
        [role ?? null, trustLevel !== undefined ? String(trustLevel) : null, fullName ?? null, id]
      );
      if (result.rows.length === 0) throw new NotFoundException('Utilisateur introuvable');
      await this.audit(req, 'user.update', 'user', id, { role, trustLevel, fullName });
      return result.rows[0];
    } catch (e) {
      if (e instanceof NotFoundException) throw e;
      throw new InternalServerErrorException('Erreur lors de la mise à jour de l\'utilisateur');
    }
  }

  @Delete('users/:id')
  async deleteUser(@Param('id') id: string, @Req() req: any) {
    assertUuid(id);
    if (id === req.user.id) throw new BadRequestException('Vous ne pouvez pas supprimer votre propre compte ici');
    const client = await this.db.getClient();
    try {
      await client.query('BEGIN');
      const ok = await anonymizeUser(client, id);
      if (!ok) throw new NotFoundException('Utilisateur introuvable');
      await client.query('COMMIT');
    } catch (e) {
      try { await client.query('ROLLBACK'); } catch (_) {}
      if (e instanceof NotFoundException) throw e;
      throw new InternalServerErrorException('Erreur lors de la suppression de l\'utilisateur');
    } finally {
      client.release();
    }
    await this.audit(req, 'user.delete', 'user', id);
    return { message: 'Utilisateur supprimé' };
  }

  @Post('users/:id/suspend')
  @HttpCode(200)
  async suspendUser(@Param('id') id: string, @Body() body: any, @Req() req: any) {
    assertUuid(id);
    if (id === req.user.id) throw new BadRequestException('Vous ne pouvez pas vous suspendre vous-même');
    const reason = typeof body?.reason === 'string' ? body.reason.slice(0, 500) : null;
    const result = await this.db.query(
      `UPDATE users SET suspended_at = NOW(), suspension_reason = $2, updated_at = NOW()
       WHERE id = $1 AND deleted_at IS NULL RETURNING id, suspended_at`,
      [id, reason],
    );
    if (result.rows.length === 0) throw new NotFoundException('Utilisateur introuvable');
    await this.audit(req, 'user.suspend', 'user', id, { reason });
    return result.rows[0];
  }

  @Post('users/:id/unsuspend')
  @HttpCode(200)
  async unsuspendUser(@Param('id') id: string, @Req() req: any) {
    assertUuid(id);
    const result = await this.db.query(
      `UPDATE users SET suspended_at = NULL, suspension_reason = NULL, updated_at = NOW()
       WHERE id = $1 AND deleted_at IS NULL RETURNING id`,
      [id],
    );
    if (result.rows.length === 0) throw new NotFoundException('Utilisateur introuvable');
    await this.audit(req, 'user.unsuspend', 'user', id);
    return { message: 'Compte réactivé' };
  }

  @Get('verifications')
  async getVerifications(@Query('status') status?: string) {
    try {
      const hasFilter = status && ['pending', 'approved', 'rejected'].includes(status);
      const result = await this.db.query(
        `SELECT v.*, u.full_name AS user_name FROM verifications v
         JOIN users u ON u.id = v.user_id
         ${hasFilter ? 'WHERE v.status = $1' : ''}
         ORDER BY v.created_at DESC`,
        hasFilter ? [status] : []
      );
      return result.rows;
    } catch (e) {
      throw new InternalServerErrorException('Erreur lors du chargement des vérifications');
    }
  }

  @Put('verifications/:id')
  async updateVerification(@Param('id') id: string, @Body() body: any, @Req() req: any) {
    assertUuid(id);
    const { status, notes } = body ?? {};
    if (!['approved', 'rejected'].includes(status)) {
      throw new BadRequestException('Statut invalide. Utilisez "approved" ou "rejected".');
    }

    const client = await this.db.getClient();
    try {
      await client.query('BEGIN');

      const verif = await client.query('SELECT * FROM verifications WHERE id = $1', [id]);
      if (verif.rows.length === 0) {
        throw new NotFoundException('Vérification introuvable');
      }
      const v = verif.rows[0];

      const result = await client.query(
        `UPDATE verifications SET status = $1, notes = COALESCE($2, notes), reviewed_at = NOW()
         WHERE id = $3 RETURNING *`,
        [status, notes, id]
      );

      if (status === 'approved') {
        const targetLevel = v.type === 'property_title' ? 2 : 1;
        await client.query('UPDATE users SET trust_level = $1, updated_at = NOW() WHERE id = $2',
          [targetLevel.toString(), v.user_id]);
        if (v.type === 'property_title' && v.property_id) {
          await client.query("UPDATE properties SET verification_badge = 'certified' WHERE id = $1", [v.property_id]);
        }
      }

      await client.query('COMMIT');
      await this.audit(req, `verification.${status}`, 'verification', id, { notes });
      return result.rows[0];
    } catch (e) {
      try { await client.query('ROLLBACK'); } catch (_) {}
      if (e instanceof NotFoundException || e instanceof BadRequestException) throw e;
      throw new InternalServerErrorException('Erreur lors de la mise à jour de la vérification');
    } finally {
      client.release();
    }
  }

  @Get('properties')
  async getAdminProperties() {
    try {
      const result = await this.db.query(
        `SELECT p.id, p.title, p.commune, p.property_type, p.listing_type, p.price_usd, p.status, p.verification_badge,
                u.full_name AS owner_name, p.created_at
         FROM properties p JOIN users u ON u.id = p.owner_id ORDER BY p.created_at DESC`
      );
      return result.rows;
    } catch (e) {
      throw new InternalServerErrorException('Erreur lors du chargement des biens');
    }
  }

  @Put('properties/:id')
  async updateAdminProperty(@Param('id') id: string, @Body() body: any, @Req() req: any) {
    assertUuid(id);
    const { status, verificationBadge } = body ?? {};
    if (status !== undefined && !PROPERTY_STATUSES.includes(status)) throw new BadRequestException('Statut invalide');
    if (verificationBadge !== undefined && !BADGES.includes(verificationBadge)) throw new BadRequestException('Badge invalide');
    try {
      const result = await this.db.query(
        `UPDATE properties SET status = COALESCE($1, status), verification_badge = COALESCE($2, verification_badge),
          updated_at = NOW() WHERE id = $3 RETURNING *`,
        [status ?? null, verificationBadge ?? null, id]
      );
      if (result.rows.length === 0) throw new NotFoundException('Bien introuvable');
      await this.audit(req, 'property.update', 'property', id, { status, verificationBadge });
      return result.rows[0];
    } catch (e) {
      if (e instanceof NotFoundException) throw e;
      throw new InternalServerErrorException('Erreur lors de la mise à jour du bien');
    }
  }

  @Delete('properties/:id')
  async deleteAdminProperty(@Param('id') id: string, @Req() req: any) {
    assertUuid(id);
    try {
      const result = await this.db.query('DELETE FROM properties WHERE id = $1 RETURNING id', [id]);
      if (result.rows.length === 0) throw new NotFoundException('Bien introuvable');
      await this.audit(req, 'property.delete', 'property', id);
      return { message: 'Bien supprimé' };
    } catch (e) {
      if (e instanceof NotFoundException) throw e;
      throw new InternalServerErrorException('Erreur lors de la suppression du bien');
    }
  }

  @Get('contracts')
  async getAdminContracts() {
    try {
      const result = await this.db.query(
        `SELECT rc.*, p.title AS property_title, u.full_name AS tenant_name, ow.full_name AS owner_name
         FROM rental_contracts rc
         JOIN properties p ON p.id = rc.property_id
         JOIN users u ON u.id = rc.tenant_id
         JOIN users ow ON ow.id = rc.owner_id
         ORDER BY rc.created_at DESC`
      );
      return result.rows;
    } catch (e) {
      throw new InternalServerErrorException('Erreur lors du chargement des contrats');
    }
  }

  @Get('revenue')
  async getRevenue() {
    try {
      const monthly = await this.db.query(
        `SELECT TO_CHAR(created_at, 'YYYY-MM') AS month, COUNT(*)::int AS transactions,
                COALESCE(SUM(amount_usd), 0)::float AS revenue
         FROM escrow_transactions WHERE status = 'released'
         GROUP BY month ORDER BY month DESC LIMIT 12`
      );
      const subscriptions = await this.db.query(
        `SELECT COUNT(*)::int AS total, COALESCE(SUM(sp.price_usd), 0)::float AS revenue
         FROM user_subscriptions us JOIN subscription_plans sp ON sp.id = us.plan_id
         WHERE us.status = 'active'`
      );
      return { monthlyRevenue: monthly.rows, subscriptions: subscriptions.rows[0] };
    } catch (e) {
      throw new InternalServerErrorException('Erreur lors du chargement des revenus');
    }
  }

  @Get('stats/monthly')
  async getMonthlyStats() {
    try {
      const result = await this.db.query(
        `SELECT TO_CHAR(created_at, 'YYYY-MM') AS month,
                COUNT(*)::int AS properties,
                SUM(COUNT(*)) OVER (ORDER BY TO_CHAR(created_at, 'YYYY-MM'))::int AS cumulative
         FROM properties GROUP BY month ORDER BY month DESC LIMIT 12`
      );
      return result.rows;
    } catch (e) {
      throw new InternalServerErrorException('Erreur lors du chargement des statistiques mensuelles');
    }
  }

  /** Transactions escrow (supervision paiements Mobile Money). */
  @Get('escrow')
  async getEscrow(@Query('status') status?: string, @Query('limit') limit?: string, @Query('offset') offset?: string) {
    const { limit: l, offset: o } = pageParams(limit, offset);
    const valid = ['initiated', 'accepted', 'paid', 'keys_confirmed', 'released', 'cancelled'];
    const st = status && valid.includes(status) ? status : null;
    try {
      const result = await this.db.query(
        `SELECT e.id, e.status, e.current_step, e.amount_usd, e.amount_cdf, e.payment_method, e.fee_percent,
                e.created_at, e.updated_at, p.title AS property_title,
                payer.full_name AS payer_name, payer.phone AS payer_phone,
                payee.full_name AS payee_name, payee.phone AS payee_phone
         FROM escrow_transactions e
         JOIN properties p ON p.id = e.property_id
         JOIN users payer ON payer.id = e.payer_id
         JOIN users payee ON payee.id = e.payee_id
         WHERE ($1::text IS NULL OR e.status::text = $1)
         ORDER BY e.created_at DESC LIMIT $2 OFFSET $3`,
        [st, l, o],
      );
      return result.rows;
    } catch (e) {
      throw new InternalServerErrorException('Erreur lors du chargement des transactions');
    }
  }

  /** Annulation d'une transaction escrow bloquée (litige) — jamais une fois libérée. */
  @Post('escrow/:id/cancel')
  @HttpCode(200)
  async cancelEscrow(@Param('id') id: string, @Body() body: any, @Req() req: any) {
    assertUuid(id);
    const result = await this.db.query(
      `UPDATE escrow_transactions SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1 AND status NOT IN ('released', 'cancelled') RETURNING id, status`,
      [id],
    );
    if (result.rows.length === 0) {
      throw new BadRequestException('Transaction introuvable ou déjà clôturée');
    }
    await this.audit(req, 'escrow.cancel', 'escrow', id, { reason: body?.reason ?? null });
    return result.rows[0];
  }

  /** Modération des avis. */
  @Get('reviews')
  async getReviews(@Query('limit') limit?: string, @Query('offset') offset?: string) {
    const { limit: l, offset: o } = pageParams(limit, offset);
    try {
      const result = await this.db.query(
        `SELECT r.id, r.rating, r.comment, r.created_at,
                rv.full_name AS reviewer_name, rv.phone AS reviewer_phone,
                re.full_name AS reviewee_name, p.title AS property_title
         FROM reviews r
         JOIN users rv ON rv.id = r.reviewer_id
         JOIN users re ON re.id = r.reviewee_id
         LEFT JOIN properties p ON p.id = r.property_id
         ORDER BY r.created_at DESC LIMIT $1 OFFSET $2`,
        [l, o],
      );
      return result.rows;
    } catch (e) {
      throw new InternalServerErrorException('Erreur lors du chargement des avis');
    }
  }

  @Delete('reviews/:id')
  async deleteReview(@Param('id') id: string, @Req() req: any) {
    assertUuid(id);
    const client = await this.db.getClient();
    try {
      await client.query('BEGIN');
      const del = await client.query('DELETE FROM reviews WHERE id = $1 RETURNING reviewee_id, rating, comment', [id]);
      if (del.rows.length === 0) throw new NotFoundException('Avis introuvable');
      const revieweeId = del.rows[0].reviewee_id;
      await client.query(
        `UPDATE users SET
           rating = COALESCE((SELECT ROUND(AVG(rating)::numeric, 1) FROM reviews WHERE reviewee_id = $1), 0),
           review_count = (SELECT COUNT(*) FROM reviews WHERE reviewee_id = $1)
         WHERE id = $1`,
        [revieweeId],
      );
      await client.query('COMMIT');
      await this.audit(req, 'review.delete', 'review', id, { rating: del.rows[0].rating, comment: del.rows[0].comment });
      return { message: 'Avis supprimé' };
    } catch (e) {
      try { await client.query('ROLLBACK'); } catch (_) {}
      if (e instanceof NotFoundException) throw e;
      throw new InternalServerErrorException('Erreur lors de la suppression de l\'avis');
    } finally {
      client.release();
    }
  }

  /** Journal des actions d'administration. */
  @Get('audit-log')
  async getAuditLog(@Query('limit') limit?: string, @Query('offset') offset?: string) {
    const { limit: l, offset: o } = pageParams(limit, offset);
    try {
      const result = await this.db.query(
        `SELECT a.id, a.action, a.target_type, a.target_id, a.details, a.created_at,
                u.full_name AS admin_name, u.phone AS admin_phone
         FROM admin_audit_log a LEFT JOIN users u ON u.id = a.admin_id
         ORDER BY a.created_at DESC LIMIT $1 OFFSET $2`,
        [l, o],
      );
      return result.rows;
    } catch (e) {
      throw new InternalServerErrorException('Erreur lors du chargement du journal');
    }
  }
}
