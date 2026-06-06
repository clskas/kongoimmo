import { Router, Request, Response } from 'express';
import { query } from '../db';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.get('/', authMiddleware, async (req: Request, res: Response) => {
  const month = req.query.month || new Date().toISOString().slice(0, 7);

  const contracts = await query(
    `SELECT rc.*, p.title FROM rental_contracts rc
     JOIN properties p ON p.id = rc.property_id
     WHERE rc.owner_id = $1`,
    [req.user!.id]
  );

  const totalRevenue = contracts.rows
    .filter((c) => c.payment_status === 'paid')
    .reduce((s, c) => s + parseFloat(c.monthly_rent_usd), 0);

  // Mock PDF response — returns JSON metadata instead of binary PDF
  res.json({
    type: 'application/pdf',
    mock: true,
    filename: `rapport-${month}.pdf`,
    message: 'Rapport mensuel PDF (mock) — en production, génération PDF réelle',
    summary: {
      month,
      totalRevenue,
      propertyCount: contracts.rows.length,
      paidCount: contracts.rows.filter((c) => c.payment_status === 'paid').length,
      lateCount: contracts.rows.filter((c) => c.payment_status === 'late').length,
    },
  });
});

export default router;
