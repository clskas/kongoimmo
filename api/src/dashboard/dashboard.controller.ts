import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { DatabaseService } from '../database/database.service';

@Controller('dashboard')
export class DashboardController {
  constructor(private db: DatabaseService) {}

  @Get('owner')
  @UseGuards(AuthGuard)
  async getOwnerDashboard(@Req() req: Request) {
    const userId = (req as any).user.id;
    const [listingsResult, contractsResult, analytics, monthlyRevenue] = await Promise.all([
      this.db.query(
        `SELECT p.id, p.title, p.emoji, p.status, p.commune, p.price_usd, p.listing_type, p.view_count
         FROM properties p WHERE p.owner_id = $1 ORDER BY p.created_at DESC`, [userId]
      ),
      this.db.query(
        `SELECT rc.*, p.title, p.emoji, u.full_name AS tenant_name
         FROM rental_contracts rc JOIN properties p ON p.id = rc.property_id
         JOIN users u ON u.id = rc.tenant_id WHERE rc.owner_id = $1`, [userId]
      ),
      this.db.query(
        `SELECT (SELECT COALESCE(SUM(view_count),0) FROM properties WHERE owner_id = $1) AS total_views,
          (SELECT COUNT(*) FROM favorites f JOIN properties p ON p.id = f.property_id WHERE p.owner_id = $1) AS total_favorites,
          (SELECT COUNT(*) FROM conversations c JOIN conversation_participants cp ON cp.conversation_id = c.id
            JOIN properties p ON p.id = c.property_id WHERE p.owner_id = $1 AND cp.user_id != $1) AS total_messages`,
        [userId]
      ),
      this.db.query(
        `SELECT TO_CHAR(r.payment_date, 'YYYY-MM') AS month, COALESCE(SUM(r.amount_usd), 0)::float AS revenue
         FROM receipts r JOIN rental_contracts rc ON rc.id = r.contract_id
         WHERE rc.owner_id = $1 AND r.payment_date >= NOW() - INTERVAL '12 months'
         GROUP BY TO_CHAR(r.payment_date, 'YYYY-MM') ORDER BY month`, [userId]
      ),
    ]);
    const listings = listingsResult.rows;
    const contracts = contractsResult.rows;
    const { total_views, total_favorites, total_messages } = analytics.rows[0];
    const revenue = contracts.filter((c: any) => c.payment_status === 'paid')
      .reduce((sum: number, c: any) => sum + parseFloat(c.monthly_rent_usd), 0);
    const pending = contracts.filter((c: any) => c.payment_status === 'late')
      .reduce((sum: number, c: any) => sum + parseFloat(c.monthly_rent_usd), 0);
    const total = contracts.length;
    const occupied = contracts.filter((c: any) => c.status === 'active').length;
    return {
      monthlyRevenue: revenue, pendingPayments: pending,
      occupancyRate: total > 0 ? Math.round((occupied / total) * 100) : 0,
      vacantProperties: total - occupied,
      totalViews: parseInt(total_views), totalFavorites: parseInt(total_favorites),
      totalMessages: parseInt(total_messages),
      revenueChart: monthlyRevenue.rows,
      properties: contracts.map((c: any) => ({ title: c.title, emoji: c.emoji, tenant: c.tenant_name, rent: c.monthly_rent_usd, paymentStatus: c.payment_status })),
      listings: listings.map((p: any) => ({ id: p.id, title: p.title, emoji: p.emoji, status: p.status, commune: p.commune, priceUsd: parseFloat(p.price_usd), listingType: p.listing_type, viewCount: p.view_count || 0 })),
    };
  }

  @Get('agency')
  @UseGuards(AuthGuard)
  async getAgencyDashboard(@Req() req: Request) {
    const agency = await this.db.query(
      'SELECT ap.* FROM agency_profiles ap JOIN users u ON u.id = ap.user_id WHERE u.id = $1',
      [(req as any).user.id]
    );
    if (agency.rows.length === 0) {
      return { companyName: 'Immo Congo SARL', partnerTier: 'gold', portfolioCount: 47, monthlyTransactions: 12, monthlyRevenueUsd: 8400, clientRating: 4.9, recentProperties: [] };
    }
    const props = await this.db.query(
      `SELECT title, price_usd, commune, listing_type, emoji, verification_badge
       FROM properties WHERE agency_id = $1 ORDER BY created_at DESC LIMIT 10`,
      [agency.rows[0].id]
    );
    const row = agency.rows[0];
    return { companyName: row.company_name, partnerTier: row.partner_tier, portfolioCount: row.portfolio_count, monthlyTransactions: row.monthly_transactions, monthlyRevenueUsd: parseFloat(row.monthly_revenue_usd), clientRating: parseFloat(row.client_rating), recentProperties: props.rows };
  }
}
