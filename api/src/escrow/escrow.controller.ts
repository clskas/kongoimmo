import { Controller, Get, Post, Param, Body, Req, UseGuards, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { DatabaseService } from '../database/database.service';
import { SerdipayService } from '../serdipay/serdipay.service';

const ESCROW_STEPS = ['initiated', 'accepted', 'paid', 'keys_confirmed', 'released'];

@Controller('escrow/transactions')
export class EscrowController {
  constructor(
    private db: DatabaseService,
    private serdipay: SerdipayService,
  ) {}

  @Get()
  @UseGuards(AuthGuard)
  async findAll(@Req() req: Request) {
    const result = await this.db.query(
      `SELECT e.*, p.title AS property_title FROM escrow_transactions e
       JOIN properties p ON p.id = e.property_id
       WHERE e.payer_id = $1 OR e.payee_id = $1 ORDER BY e.created_at DESC`,
      [(req as any).user.id],
    );
    return result.rows;
  }

  @Post()
  @UseGuards(AuthGuard)
  async create(@Body() body: any, @Req() req: Request) {
    const { propertyId, payeeId, amountUsd } = body;
    if ((req as any).user.id === payeeId) {
      throw new BadRequestException('Impossible de créer une transaction vers soi-même');
    }
    const [prop, payee] = await Promise.all([
      this.db.query('SELECT id FROM properties WHERE id = $1', [propertyId || null]),
      this.db.query('SELECT id FROM users WHERE id = $1', [payeeId]),
    ]);
    if (prop.rows.length === 0) throw new BadRequestException('Bien introuvable');
    if (payee.rows.length === 0) throw new BadRequestException('Destinataire introuvable');
    const rateResult = await this.db.query('SELECT rate FROM exchange_rates ORDER BY fetched_at DESC LIMIT 1');
    const rate = rateResult.rows[0]?.rate || 2800;
    const result = await this.db.query(
      `INSERT INTO escrow_transactions (property_id, payer_id, payee_id, amount_usd, amount_cdf, status, current_step)
       VALUES ($1, $2, $3, $4, $5, 'initiated', 1) RETURNING *`,
      [propertyId, (req as any).user.id, payeeId, amountUsd, amountUsd * rate],
    );
    return result.rows[0];
  }

  @Post(':id/advance')
  @UseGuards(AuthGuard)
  async advance(@Param('id') id: string, @Req() req: Request) {
    const escrow = await this.db.query('SELECT * FROM escrow_transactions WHERE id = $1', [id]);
    if (escrow.rows.length === 0) throw new BadRequestException('Transaction introuvable');
    const tx = escrow.rows[0];
    const user = (req as any).user;
    const isPayer = tx.payer_id === user.id;
    const isPayee = tx.payee_id === user.id;
    if (!isPayer && !isPayee && user.role !== 'admin') {
      throw new UnauthorizedException('Non autorisé');
    }
    if (tx.status === 'cancelled') throw new BadRequestException('Transaction annulée');
    const step = tx.current_step;
    if (step >= 5) return tx;
    if (step === 1 && !isPayee) throw new BadRequestException('Seul le destinataire peut accepter');
    if (step === 2 && !isPayer) throw new BadRequestException('Seul le payeur peut effectuer le paiement');
    if (step === 3 && !isPayee) throw new BadRequestException('Seul le destinataire peut confirmer les clés');
    // Libération des fonds : uniquement le payeur (locataire/acheteur) qui confirme avoir reçu les clés
    // — sinon le bénéficiaire pourrait se libérer lui-même les fonds séquestrés.
    if (step === 4 && !isPayer) throw new BadRequestException('Seul le payeur peut libérer les fonds');

    // Step 2 → paid: initiate SerdiPay Mobile Money
    if (step === 2) {
      if (!user.phone) {
        throw new BadRequestException('Liez un numéro de téléphone à votre compte (Profil) pour payer par Mobile Money');
      }
      const payment = await this.serdipay.initiatePayment({
        amountUsd: Number(tx.amount_usd),
        phone: user.phone,
        purpose: 'escrow',
        referenceId: id,
        userId: user.id,
      });
      if (payment.status !== 'completed') {
        return { ...tx, payment, message: 'Paiement initié — confirmation en attente' };
      }
      const result = await this.db.query(
        `UPDATE escrow_transactions
         SET current_step = 3, status = 'paid', payment_method = $1, updated_at = NOW()
         WHERE id = $2 RETURNING *`,
        [payment.provider === 'mock' ? 'serdipay_mock' : 'serdipay', id],
      );
      return { ...result.rows[0], payment };
    }

    const nextStep = step + 1;
    const result = await this.db.query(
      `UPDATE escrow_transactions SET current_step = $1, status = $2, updated_at = NOW() WHERE id = $3 RETURNING *`,
      [nextStep, ESCROW_STEPS[nextStep - 1] || 'released', id],
    );
    return result.rows[0];
  }
}
