import { Controller, Get, Put, Delete, Param, Body, Query, UseGuards, NotFoundException, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { AdminGuard } from '../auth/roles.guard';
import { DatabaseService } from '../database/database.service';

@Controller('admin')
@UseGuards(AuthGuard, AdminGuard)
export class AdminController {
  constructor(private db: DatabaseService) {}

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
  async getUsers() {
    try {
      const result = await this.db.query(
        `SELECT id, phone, full_name, role, trust_level, rating, review_count, created_at
         FROM users ORDER BY created_at DESC`
      );
      return result.rows;
    } catch (e) {
      throw new InternalServerErrorException('Erreur lors du chargement des utilisateurs');
    }
  }

  @Put('users/:id')
  async updateUser(@Param('id') id: string, @Body() body: any) {
    try {
      const { role, trustLevel, fullName } = body;
      const result = await this.db.query(
        `UPDATE users SET role = COALESCE($1, role), trust_level = COALESCE($2, trust_level),
          full_name = COALESCE($3, full_name), updated_at = NOW()
         WHERE id = $4 RETURNING id, phone, full_name, role, trust_level`,
        [role, trustLevel, fullName, id]
      );
      if (result.rows.length === 0) throw new NotFoundException('Utilisateur introuvable');
      return result.rows[0];
    } catch (e) {
      if (e instanceof NotFoundException) throw e;
      throw new InternalServerErrorException('Erreur lors de la mise à jour de l\'utilisateur');
    }
  }

  @Delete('users/:id')
  async deleteUser(@Param('id') id: string) {
    try {
      const result = await this.db.query('DELETE FROM users WHERE id = $1 RETURNING id', [id]);
      if (result.rows.length === 0) throw new NotFoundException('Utilisateur introuvable');
      return { message: 'Utilisateur supprimé' };
    } catch (e) {
      if (e instanceof NotFoundException) throw e;
      throw new InternalServerErrorException('Erreur lors de la suppression de l\'utilisateur');
    }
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
  async updateVerification(@Param('id') id: string, @Body() body: any) {
    const { status, notes } = body;
    if (!['approved', 'rejected'].includes(status)) {
      throw new BadRequestException('Statut invalide. Utilisez "approved" ou "rejected".');
    }

    const client = await this.db.getClient();
    try {
      await client.query('BEGIN');

      const verif = await client.query('SELECT * FROM verifications WHERE id = $1', [id]);
      if (verif.rows.length === 0) {
        await client.query('ROLLBACK');
        client.release();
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
      client.release();
      return result.rows[0];
    } catch (e) {
      try { await client.query('ROLLBACK'); } catch (_) {}
      client.release();
      if (e instanceof NotFoundException || e instanceof BadRequestException) throw e;
      throw new InternalServerErrorException('Erreur lors de la mise à jour de la vérification');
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
  async updateAdminProperty(@Param('id') id: string, @Body() body: any) {
    try {
      const { status, verificationBadge } = body;
      const result = await this.db.query(
        `UPDATE properties SET status = COALESCE($1, status), verification_badge = COALESCE($2, verification_badge),
          updated_at = NOW() WHERE id = $3 RETURNING *`,
        [status, verificationBadge, id]
      );
      if (result.rows.length === 0) throw new NotFoundException('Bien introuvable');
      return result.rows[0];
    } catch (e) {
      if (e instanceof NotFoundException) throw e;
      throw new InternalServerErrorException('Erreur lors de la mise à jour du bien');
    }
  }

  @Delete('properties/:id')
  async deleteAdminProperty(@Param('id') id: string) {
    try {
      const result = await this.db.query('DELETE FROM properties WHERE id = $1 RETURNING id', [id]);
      if (result.rows.length === 0) throw new NotFoundException('Bien introuvable');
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
}
