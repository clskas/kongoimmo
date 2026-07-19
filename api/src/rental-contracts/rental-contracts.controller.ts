import {
  Controller, Get, Post, Put, Delete, Param, Body, Req, UseGuards,
  BadRequestException, ForbiddenException, NotFoundException,
} from '@nestjs/common';
import { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { DatabaseService } from '../database/database.service';
import { NotificationsService } from '../notifications/notifications.service';
import { createHash } from 'crypto';

@Controller('rental-contracts')
export class RentalContractsController {
  constructor(
    private db: DatabaseService,
    private notifications: NotificationsService,
  ) {}

  @Get()
  @UseGuards(AuthGuard)
  async findAll(@Req() req: Request) {
    const result = await this.db.query(
      `SELECT rc.*, p.title, p.emoji, u.full_name AS tenant_name
       FROM rental_contracts rc JOIN properties p ON p.id = rc.property_id
       JOIN users u ON u.id = rc.tenant_id
       WHERE rc.owner_id = $1 ORDER BY rc.created_at DESC`,
      [(req as any).user.id]
    );
    return result.rows;
  }

  @Get('my')
  @UseGuards(AuthGuard)
  async findMy(@Req() req: Request) {
    const result = await this.db.query(
      `SELECT rc.*, p.title, p.emoji, u.full_name AS owner_name
       FROM rental_contracts rc JOIN properties p ON p.id = rc.property_id
       JOIN users u ON u.id = rc.owner_id
       WHERE rc.tenant_id = $1 ORDER BY rc.created_at DESC`,
      [(req as any).user.id]
    );
    return result.rows;
  }

  @Post()
  @UseGuards(AuthGuard)
  async create(@Body() body: any, @Req() req: Request) {
    const { propertyId, tenantId, monthlyRentUsd, startDate, endDate } = body;
    if (tenantId === (req as any).user.id) {
      throw new BadRequestException('Impossible de créer un contrat avec soi-même');
    }
    const result = await this.db.query(
      `INSERT INTO rental_contracts (property_id, owner_id, tenant_id, monthly_rent_usd, start_date, end_date, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'pending') RETURNING *`,
      [propertyId, (req as any).user.id, tenantId, monthlyRentUsd, startDate, endDate || null]
    );
    this.notifications.create(tenantId, 'contract',
      'Nouveau contrat à signer',
      `Un contrat de location vous a été envoyé.`,
      `/contrats/${result.rows[0].id}`
    );
    return result.rows[0];
  }

  @Put(':id')
  @UseGuards(AuthGuard)
  async update(@Param('id') id: string, @Body() body: any, @Req() req: Request) {
    const { monthlyRentUsd, status, endDate, paymentStatus } = body;
    const result = await this.db.query(
      `UPDATE rental_contracts SET
        monthly_rent_usd = COALESCE($1, monthly_rent_usd),
        status = COALESCE($2, status),
        end_date = COALESCE($3, end_date),
        payment_status = COALESCE($4, payment_status)
       WHERE id = $5 AND owner_id = $6 RETURNING *`,
      [monthlyRentUsd, status, endDate, paymentStatus, id, (req as any).user.id]
    );
    if (result.rows.length === 0) throw new NotFoundException('Contrat introuvable');
    return result.rows[0];
  }

  @Delete(':id')
  @UseGuards(AuthGuard)
  async remove(@Param('id') id: string, @Req() req: Request) {
    const existing = await this.db.query('SELECT owner_id FROM rental_contracts WHERE id = $1', [id]);
    if (existing.rows.length === 0) throw new NotFoundException('Contrat introuvable');
    if (existing.rows[0].owner_id !== (req as any).user.id) {
      throw new ForbiddenException('Seul le propriétaire peut résilier');
    }
    await this.db.query(
      `UPDATE rental_contracts SET status = 'terminated' WHERE id = $1`,
      [id]
    );
    return { message: 'Contrat terminé' };
  }

  @Put(':id/sign')
  @UseGuards(AuthGuard)
  async sign(@Param('id') id: string, @Req() req: Request) {
    const userId = (req as any).user.id;
    const contract = await this.db.query(
      'SELECT * FROM rental_contracts WHERE id = $1', [id]
    );
    if (contract.rows.length === 0) return { error: 'Contrat introuvable' };
    const c = contract.rows[0];
    if (c.status !== 'pending' && c.status !== 'active') return { error: 'Contrat non modifiable' };

    const isOwner = c.owner_id === userId;
    const isTenant = c.tenant_id === userId;
    if (!isOwner && !isTenant) return { error: 'Non autorisé' };

    const hashInput = `${c.id}:${c.monthly_rent_usd}:${c.start_date}:${userId}:${Date.now()}`;
    const signatureHash = createHash('sha256').update(hashInput).digest('hex').slice(0, 16);

    if (isOwner) {
      await this.db.query(
        `UPDATE rental_contracts SET signed_by_owner = true, signature_hash = COALESCE(signature_hash, $1)
         WHERE id = $2`, [signatureHash, id]
      );
      this.notifications.create(c.tenant_id, 'contract',
        'Contrat signé par le propriétaire',
        'Le propriétaire a signé le contrat. Votre signature est requise.',
        `/contrats/${id}`
      );
    } else {
      await this.db.query(
        `UPDATE rental_contracts SET signed_by_tenant = true, signature_hash = COALESCE(signature_hash, $1)
         WHERE id = $2`, [signatureHash, id]
      );
      this.notifications.create(c.owner_id, 'contract',
        'Contrat signé par le locataire',
        'Le locataire a signé le contrat.',
        `/contrats/${id}`
      );
    }

    const updated = await this.db.query('SELECT * FROM rental_contracts WHERE id = $1', [id]);
    const row = updated.rows[0];
    if (row.signed_by_owner && row.signed_by_tenant) {
      await this.db.query(
        `UPDATE rental_contracts SET status = 'active', signed_at = NOW() WHERE id = $1`,
        [id]
      );
      this.notifications.create(c.owner_id, 'contract',
        'Contrat signé par les deux parties',
        'Le contrat est désormais actif.',
        `/contrats/${id}`
      );
      this.notifications.create(c.tenant_id, 'contract',
        'Contrat signé par les deux parties',
        'Le contrat est désormais actif.',
        `/contrats/${id}`
      );
    }
    return this.db.query('SELECT * FROM rental_contracts WHERE id = $1', [id]).then(r => r.rows[0]);
  }

  @Put(':id/document')
  @UseGuards(AuthGuard)
  async uploadDocument(@Param('id') id: string, @Body() body: any, @Req() req: Request) {
    const { documentUrl } = body;
    if (!documentUrl) return { error: 'documentUrl requis' };
    const result = await this.db.query(
      `UPDATE rental_contracts SET document_url = $1 WHERE id = $2 AND owner_id = $3 RETURNING *`,
      [documentUrl, id, (req as any).user.id]
    );
    if (result.rows.length === 0) return { error: 'Contrat introuvable' };
    return result.rows[0];
  }
}
