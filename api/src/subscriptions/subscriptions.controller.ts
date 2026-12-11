import {
  Controller, Get, Post, Put, Delete, Param, Body, Req, UseGuards,
  NotFoundException, BadRequestException, InternalServerErrorException,
} from '@nestjs/common';
import { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { AdminGuard } from '../auth/roles.guard';
import { DatabaseService } from '../database/database.service';
import { NotificationsService } from '../notifications/notifications.service';
import { SerdipayService } from '../serdipay/serdipay.service';

const SUB_STATUSES = ['active', 'cancelled', 'expired', 'trial'] as const;

@Controller()
export class SubscriptionsController {
  constructor(
    private db: DatabaseService,
    private notifications: NotificationsService,
    private serdipay: SerdipayService,
  ) {}

  @Get('subscription-plans')
  async getPlans() {
    try {
      const result = await this.db.query(
        'SELECT * FROM subscription_plans WHERE is_active = true ORDER BY sort_order',
      );
      return result.rows;
    } catch {
      throw new InternalServerErrorException('Erreur lors du chargement des plans');
    }
  }

  @Get('admin/subscription-plans')
  @UseGuards(AuthGuard, AdminGuard)
  async getAdminPlans() {
    try {
      const result = await this.db.query('SELECT * FROM subscription_plans ORDER BY sort_order');
      return result.rows;
    } catch {
      throw new InternalServerErrorException('Erreur lors du chargement des plans');
    }
  }

  @Post('admin/subscription-plans')
  @UseGuards(AuthGuard, AdminGuard)
  async createPlan(@Body() body: any) {
    try {
      const {
        name, description, priceUsd, durationDays, features,
        maxProperties, maxAds, prioritySupport, sortOrder,
      } = body;
      if (!name || priceUsd == null) {
        throw new BadRequestException('Nom et prix requis');
      }
      const result = await this.db.query(
        `INSERT INTO subscription_plans (name, description, price_usd, duration_days, features, max_properties, max_ads, priority_support, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
        [
          name, description, priceUsd, durationDays || 30, features || [],
          maxProperties ?? -1, maxAds ?? -1, prioritySupport || false, sortOrder || 0,
        ],
      );
      return result.rows[0];
    } catch (e) {
      if (e instanceof BadRequestException) throw e;
      throw new InternalServerErrorException('Erreur lors de la création du plan');
    }
  }

  @Put('admin/subscription-plans/:id')
  @UseGuards(AuthGuard, AdminGuard)
  async updatePlan(@Param('id') id: string, @Body() body: any) {
    try {
      const {
        name, description, priceUsd, durationDays, features,
        maxProperties, maxAds, prioritySupport, isActive, sortOrder,
      } = body;
      const result = await this.db.query(
        `UPDATE subscription_plans SET
          name = COALESCE($1, name), description = COALESCE($2, description),
          price_usd = COALESCE($3, price_usd), duration_days = COALESCE($4, duration_days),
          features = COALESCE($5, features), max_properties = COALESCE($6, max_properties),
          max_ads = COALESCE($7, max_ads), priority_support = COALESCE($8, priority_support),
          is_active = COALESCE($9, is_active), sort_order = COALESCE($10, sort_order),
          updated_at = NOW() WHERE id = $11 RETURNING *`,
        [name, description, priceUsd, durationDays, features, maxProperties, maxAds, prioritySupport, isActive, sortOrder, id],
      );
      if (result.rows.length === 0) throw new NotFoundException('Plan introuvable');
      return result.rows[0];
    } catch (e) {
      if (e instanceof NotFoundException) throw e;
      throw new InternalServerErrorException('Erreur lors de la mise à jour du plan');
    }
  }

  @Delete('admin/subscription-plans/:id')
  @UseGuards(AuthGuard, AdminGuard)
  async deletePlan(@Param('id') id: string) {
    try {
      const activeSubs = await this.db.query(
        `SELECT COUNT(*)::int AS n FROM user_subscriptions
         WHERE plan_id = $1 AND status IN ('active', 'trial') AND expires_at > NOW()`,
        [id],
      );
      if (activeSubs.rows[0]?.n > 0) {
        const result = await this.db.query(
          `UPDATE subscription_plans SET is_active = false, updated_at = NOW() WHERE id = $1 RETURNING *`,
          [id],
        );
        if (result.rows.length === 0) throw new NotFoundException('Plan introuvable');
        return { message: 'Plan désactivé (abonnés actifs)', plan: result.rows[0], soft: true };
      }
      const result = await this.db.query('DELETE FROM subscription_plans WHERE id = $1 RETURNING id', [id]);
      if (result.rows.length === 0) throw new NotFoundException('Plan introuvable');
      return { message: 'Plan supprimé' };
    } catch (e) {
      if (e instanceof NotFoundException) throw e;
      throw new InternalServerErrorException('Erreur lors de la suppression du plan');
    }
  }

  @Get('subscriptions/my')
  @UseGuards(AuthGuard)
  async getMySubscription(@Req() req: Request) {
    try {
      const userId = (req as any).user.id;
      const result = await this.db.query(
        `SELECT us.*, sp.name AS plan_name, sp.features, sp.max_properties, sp.max_ads,
                sp.priority_support, sp.price_usd
         FROM user_subscriptions us JOIN subscription_plans sp ON sp.id = us.plan_id
         WHERE us.user_id = $1 AND us.status = 'active' AND us.expires_at > NOW()
         ORDER BY us.created_at DESC LIMIT 1`,
        [userId],
      );
      return result.rows[0] || null;
    } catch {
      throw new InternalServerErrorException('Erreur lors du chargement de votre abonnement');
    }
  }

  @Post('subscriptions')
  @UseGuards(AuthGuard)
  async subscribe(@Body() body: any, @Req() req: Request) {
    const { planId, autoRenew } = body;
    const user = (req as any).user;
    if (!planId) throw new BadRequestException('Plan requis');

    const plan = await this.db.query(
      'SELECT * FROM subscription_plans WHERE id = $1 AND is_active = true',
      [planId],
    );
    if (plan.rows.length === 0) throw new BadRequestException('Plan invalide ou inactif');
    const planRow = plan.rows[0];
    const price = Number(planRow.price_usd);

    // Paid plans go through SerdiPay
    if (price > 0) {
      if (!user.phone) {
        throw new BadRequestException('Liez un numéro de téléphone à votre compte (Profil) pour payer par Mobile Money');
      }
      const payment = await this.serdipay.initiatePayment({
        amountUsd: price,
        phone: user.phone,
        purpose: 'subscription',
        referenceId: planId,
        userId: user.id,
        metadata: { autoRenew: String(autoRenew !== false) },
      });
      if (payment.status !== 'completed') {
        return { payment, message: 'Paiement initié — abonnement après confirmation' };
      }
    }

    const client = await this.db.getClient();
    try {
      await client.query('BEGIN');
      const existing = await client.query(
        "SELECT id FROM user_subscriptions WHERE user_id = $1 AND status = 'active' AND expires_at > NOW()",
        [user.id],
      );
      if (existing.rows.length > 0) {
        await client.query(
          "UPDATE user_subscriptions SET status = 'cancelled', updated_at = NOW() WHERE id = $1",
          [existing.rows[0].id],
        );
      }
      const result = await client.query(
        `INSERT INTO user_subscriptions (user_id, plan_id, status, expires_at, auto_renew, payment_method)
         VALUES ($1, $2, 'active', NOW() + INTERVAL '1 day' * $3, $4, $5) RETURNING *`,
        [user.id, planId, planRow.duration_days, autoRenew !== false, price > 0 ? 'serdipay' : 'free'],
      );
      await client.query('COMMIT');

      try {
        await this.notifications.create(
          user.id,
          'subscription',
          `Abonnement ${planRow.name} activé`,
          `Votre abonnement ${planRow.name} est actif jusqu'au ${new Date(result.rows[0].expires_at).toLocaleDateString('fr-FR')}.`,
        );
      } catch (_) { /* notif non bloquante */ }
      return { ...result.rows[0], planName: planRow.name };
    } catch (e) {
      try { await client.query('ROLLBACK'); } catch (_) {}
      if (e instanceof BadRequestException) throw e;
      throw new InternalServerErrorException('Erreur lors de la souscription');
    } finally {
      client.release();
    }
  }

  @Get('admin/subscriptions')
  @UseGuards(AuthGuard, AdminGuard)
  async getAdminSubscriptions() {
    try {
      const result = await this.db.query(
        `SELECT us.*, u.full_name AS user_name, u.phone, sp.name AS plan_name
         FROM user_subscriptions us
         JOIN users u ON u.id = us.user_id
         JOIN subscription_plans sp ON sp.id = us.plan_id
         ORDER BY us.created_at DESC`,
      );
      return result.rows;
    } catch {
      throw new InternalServerErrorException('Erreur lors du chargement des abonnements');
    }
  }

  @Put('admin/subscriptions/:id')
  @UseGuards(AuthGuard, AdminGuard)
  async updateSubscriptionStatus(@Param('id') id: string, @Body() body: { status: string }) {
    const status = body.status;
    if (!SUB_STATUSES.includes(status as any)) {
      throw new BadRequestException('Statut invalide (active|cancelled|expired|trial)');
    }
    try {
      const result = await this.db.query(
        `UPDATE user_subscriptions SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
        [status, id],
      );
      if (result.rows.length === 0) throw new NotFoundException('Abonnement introuvable');
      return result.rows[0];
    } catch (e) {
      if (e instanceof NotFoundException || e instanceof BadRequestException) throw e;
      throw new InternalServerErrorException('Erreur lors de la mise à jour du statut');
    }
  }
}
