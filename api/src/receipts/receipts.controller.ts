import { Controller, Get, Post, Put, Delete, Param, Body, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { DatabaseService } from '../database/database.service';

@Controller('receipts')
@UseGuards(AuthGuard)
export class ReceiptsController {
  constructor(private db: DatabaseService) {}

  @Get()
  async findAll(@Req() req: Request) {
    const result = await this.db.query(
      `SELECT r.*, p.title AS property_title, p.emoji, rc.monthly_rent_usd
       FROM receipts r JOIN rental_contracts rc ON rc.id = r.contract_id
       JOIN properties p ON p.id = rc.property_id
       WHERE rc.owner_id = $1 ORDER BY r.payment_date DESC`,
      [(req as any).user.id]
    );
    return result.rows;
  }

  @Post()
  async create(@Body() body: any, @Req() req: Request) {
    const { contractId, month, amountUsd, paymentMethod } = body;
    const result = await this.db.query(
      `INSERT INTO receipts (contract_id, month, amount_usd, payment_method)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [contractId, month, amountUsd, paymentMethod || 'mobile_money']
    );
    return result.rows[0];
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any, @Req() req: Request) {
    const check = await this.db.query(
      `SELECT r.id FROM receipts r JOIN rental_contracts rc ON rc.id = r.contract_id
       WHERE r.id = $1 AND rc.owner_id = $2`, [id, (req as any).user.id]
    );
    if (check.rows.length === 0) return { error: 'Quittance introuvable' };
    const { month, amountUsd, paymentMethod } = body;
    const result = await this.db.query(
      `UPDATE receipts SET month = COALESCE($1, month), amount_usd = COALESCE($2, amount_usd),
        payment_method = COALESCE($3, payment_method) WHERE id = $4 RETURNING *`,
      [month, amountUsd, paymentMethod, id]
    );
    return result.rows[0];
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Req() req: Request) {
    const check = await this.db.query(
      `SELECT r.id FROM receipts r JOIN rental_contracts rc ON rc.id = r.contract_id
       WHERE r.id = $1 AND rc.owner_id = $2`, [id, (req as any).user.id]
    );
    if (check.rows.length === 0) return { error: 'Quittance introuvable' };
    await this.db.query('DELETE FROM receipts WHERE id = $1', [id]);
    return { ok: true };
  }
}
