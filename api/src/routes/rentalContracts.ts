import { Router, Request, Response } from 'express';
import { query } from '../db';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.get('/', authMiddleware, async (req: Request, res: Response) => {
  const result = await query(
    `SELECT rc.*, p.title, u.full_name AS tenant_name
     FROM rental_contracts rc
     JOIN properties p ON p.id = rc.property_id
     JOIN users u ON u.id = rc.tenant_id
     WHERE rc.owner_id = $1 OR rc.tenant_id = $1
     ORDER BY rc.created_at DESC`,
    [req.user!.id]
  );
  res.json(result.rows);
});

router.post('/', authMiddleware, async (req: Request, res: Response) => {
  const { propertyId, tenantId, monthlyRentUsd, startDate, endDate } = req.body;
  const result = await query(
    `INSERT INTO rental_contracts (property_id, owner_id, tenant_id, monthly_rent_usd, start_date, end_date)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [propertyId, req.user!.id, tenantId, monthlyRentUsd, startDate, endDate]
  );
  res.status(201).json(result.rows[0]);
});

router.put('/:id', authMiddleware, async (req: Request, res: Response) => {
  const { status, paymentStatus } = req.body;
  const result = await query(
    `UPDATE rental_contracts SET
      status = COALESCE($1, status),
      payment_status = COALESCE($2, payment_status)
     WHERE id = $3 RETURNING *`,
    [status, paymentStatus, req.params.id]
  );
  res.json(result.rows[0]);
});

router.delete('/:id', authMiddleware, async (req: Request, res: Response) => {
  await query("UPDATE rental_contracts SET status = 'terminated' WHERE id = $1", [req.params.id]);
  res.json({ message: 'Contrat terminé' });
});

export default router;
