import { Router, Request, Response } from 'express';
import { query } from '../db';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.get('/owner', authMiddleware, async (req: Request, res: Response) => {
  const contracts = await query(
    `SELECT rc.*, p.title, p.emoji, u.full_name AS tenant_name
     FROM rental_contracts rc
     JOIN properties p ON p.id = rc.property_id
     JOIN users u ON u.id = rc.tenant_id
     WHERE rc.owner_id = $1`,
    [req.user!.id]
  );

  const revenue = contracts.rows
    .filter((c) => c.payment_status === 'paid')
    .reduce((sum, c) => sum + parseFloat(c.monthly_rent_usd), 0);

  const pending = contracts.rows
    .filter((c) => c.payment_status === 'late')
    .reduce((sum, c) => sum + parseFloat(c.monthly_rent_usd), 0);

  const total = contracts.rows.length;
  const occupied = contracts.rows.filter((c) => c.status === 'active').length;

  res.json({
    monthlyRevenue: revenue,
    pendingPayments: pending,
    occupancyRate: total > 0 ? Math.round((occupied / total) * 100) : 0,
    vacantProperties: total - occupied,
    properties: contracts.rows.map((c) => ({
      title: c.title,
      emoji: c.emoji,
      tenant: c.tenant_name,
      rent: c.monthly_rent_usd,
      paymentStatus: c.payment_status,
    })),
  });
});

router.get('/agency', authMiddleware, async (req: Request, res: Response) => {
  const agency = await query(
    `SELECT ap.* FROM agency_profiles ap
     JOIN users u ON u.id = ap.user_id WHERE u.id = $1`,
    [req.user!.id]
  );

  if (agency.rows.length === 0) {
    // Return demo data for non-agency users viewing demo
    res.json({
      companyName: 'Immo Congo SARL',
      partnerTier: 'gold',
      portfolioCount: 47,
      monthlyTransactions: 12,
      monthlyRevenueUsd: 8400,
      clientRating: 4.9,
      recentProperties: [],
    });
    return;
  }

  const props = await query(
    `SELECT title, price_usd, commune, listing_type, emoji, verification_badge
     FROM properties WHERE agency_id = $1 ORDER BY created_at DESC LIMIT 10`,
    [agency.rows[0].id]
  );

  const row = agency.rows[0];
  res.json({
    companyName: row.company_name,
    partnerTier: row.partner_tier,
    portfolioCount: row.portfolio_count,
    monthlyTransactions: row.monthly_transactions,
    monthlyRevenueUsd: parseFloat(String(row.monthly_revenue_usd)),
    clientRating: parseFloat(String(row.client_rating)),
    recentProperties: props.rows,
  });
});

export default router;
