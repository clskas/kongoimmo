import {
  Controller,
  Post,
  Body,
  Req,
  Headers,
  UseGuards,
  BadRequestException,
  UnauthorizedException,
  InternalServerErrorException,
} from '@nestjs/common';
import { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { DatabaseService } from '../database/database.service';
import { NotificationsService } from '../notifications/notifications.service';
import { SerdipayService, SerdipayPaymentPurpose } from './serdipay.service';

@Controller('serdipay')
export class SerdipayController {
  constructor(
    private serdipay: SerdipayService,
    private db: DatabaseService,
    private notifications: NotificationsService,
  ) {}

  @Post('payments/initiate')
  @UseGuards(AuthGuard)
  async initiate(
    @Body()
    body: {
      purpose: SerdipayPaymentPurpose;
      referenceId: string;
      amountUsd?: number;
      phone?: string;
      planId?: string;
      autoRenew?: boolean;
    },
    @Req() req: Request,
  ) {
    const user = (req as any).user;
    const purpose = body.purpose;
    if (!purpose || !['escrow', 'subscription'].includes(purpose)) {
      throw new BadRequestException('Type de paiement invalide');
    }
    if (!body.referenceId && purpose === 'escrow') {
      throw new BadRequestException('Référence transaction requise');
    }

    let amountUsd = body.amountUsd;
    let referenceId = body.referenceId;
    const phone = body.phone || user.phone;

    if (purpose === 'escrow') {
      const escrow = await this.db.query('SELECT * FROM escrow_transactions WHERE id = $1', [referenceId]);
      if (escrow.rows.length === 0) throw new BadRequestException('Transaction introuvable');
      const tx = escrow.rows[0];
      if (tx.payer_id !== user.id && user.role !== 'admin') {
        throw new UnauthorizedException('Non autorisé');
      }
      if (tx.current_step !== 2) {
        throw new BadRequestException('Cette transaction n\'est pas en attente de paiement');
      }
      amountUsd = Number(tx.amount_usd);
    }

    if (purpose === 'subscription') {
      const planId = body.planId || body.referenceId;
      const plan = await this.db.query(
        'SELECT * FROM subscription_plans WHERE id = $1 AND is_active = true',
        [planId],
      );
      if (plan.rows.length === 0) throw new BadRequestException('Plan invalide ou inactif');
      const planRow = plan.rows[0];
      amountUsd = Number(planRow.price_usd);
      referenceId = planId;

      if (amountUsd <= 0) {
        const sub = await this.activateSubscription(user.id, planRow, body.autoRenew !== false, 'free');
        return { payment: { paymentId: 'free', status: 'completed', mock: true, provider: 'mock' }, subscription: sub };
      }
    }

    if (amountUsd == null || amountUsd < 0) {
      throw new BadRequestException('Montant invalide');
    }

    const payment = await this.serdipay.initiatePayment({
      amountUsd,
      phone,
      purpose,
      referenceId,
      userId: user.id,
      metadata: {
        planId: body.planId || '',
        autoRenew: String(body.autoRenew !== false),
      },
    });

    if (payment.status === 'completed') {
      await this.fulfillPayment(payment.paymentId, purpose, referenceId, user.id, body);
    }

    return { payment };
  }

  @Post('webhooks')
  async webhook(
    @Headers('x-serdipay-signature') signature: string | undefined,
    @Body() body: { paymentId?: string; status?: string; external_reference?: string },
  ) {
    const raw = JSON.stringify(body);
    if (!this.serdipay.verifyWebhookSignature(signature, raw)) {
      throw new UnauthorizedException('Signature webhook invalide');
    }
    if (!body.paymentId || body.status !== 'completed') {
      return { ok: true, ignored: true };
    }

    const pending = this.serdipay.peekPending(body.paymentId) || this.serdipay.consumePending(body.paymentId);
    if (!pending && body.external_reference) {
      return { ok: true, message: 'Paiement inconnu (déjà traité ou expiré)' };
    }
    if (pending) {
      this.serdipay.consumePending(body.paymentId);
      await this.fulfillPayment(
        body.paymentId,
        pending.purpose,
        pending.referenceId,
        pending.userId,
        {
          planId: pending.metadata?.planId,
          autoRenew: pending.metadata?.autoRenew !== 'false',
        },
      );
    }
    return { ok: true };
  }

  private async fulfillPayment(
    paymentId: string,
    purpose: SerdipayPaymentPurpose,
    referenceId: string,
    userId: string,
    opts: { planId?: string; autoRenew?: boolean },
  ) {
    if (purpose === 'escrow') {
      const escrow = await this.db.query('SELECT * FROM escrow_transactions WHERE id = $1', [referenceId]);
      if (escrow.rows.length === 0) return;
      const tx = escrow.rows[0];
      if (tx.current_step !== 2) return;
      await this.db.query(
        `UPDATE escrow_transactions
         SET current_step = 3, status = 'paid', payment_method = 'serdipay', updated_at = NOW()
         WHERE id = $1`,
        [referenceId],
      );
      await this.notifications.create(
        userId,
        'escrow',
        'Paiement reçu',
        `Votre paiement sécurisé (${paymentId}) a été confirmé.`,
      );
      return;
    }

    if (purpose === 'subscription') {
      const planId = opts.planId || referenceId;
      const plan = await this.db.query('SELECT * FROM subscription_plans WHERE id = $1', [planId]);
      if (plan.rows.length === 0) return;
      await this.activateSubscription(userId, plan.rows[0], opts.autoRenew !== false, 'serdipay');
    }
  }

  private async activateSubscription(
    userId: string,
    planRow: any,
    autoRenew: boolean,
    paymentMethod: string,
  ) {
    const client = await this.db.getClient();
    try {
      await client.query('BEGIN');
      const existing = await client.query(
        "SELECT id FROM user_subscriptions WHERE user_id = $1 AND status = 'active' AND expires_at > NOW()",
        [userId],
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
        [userId, planRow.id, planRow.duration_days, autoRenew, paymentMethod],
      );
      await client.query('COMMIT');
      try {
        await this.notifications.create(
          userId,
          'subscription',
          `Abonnement ${planRow.name} activé`,
          `Votre abonnement ${planRow.name} est actif jusqu'au ${new Date(result.rows[0].expires_at).toLocaleDateString('fr-FR')}.`,
        );
      } catch (_) { /* notif non bloquante */ }
      return { ...result.rows[0], planName: planRow.name };
    } catch (e) {
      try { await client.query('ROLLBACK'); } catch (_) {}
      throw new InternalServerErrorException('Erreur activation abonnement');
    } finally {
      client.release();
    }
  }
}
