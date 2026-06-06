import { Router, Request, Response } from 'express';
import { query } from '../db';
import { authMiddleware } from '../middleware/auth';

const router = Router();

const ESCROW_STEPS = [
  'initiated',
  'accepted',
  'paid',
  'keys_confirmed',
  'released',
];

router.get('/', authMiddleware, async (req: Request, res: Response) => {
  const result = await query(
    `SELECT e.*, p.title AS property_title
     FROM escrow_transactions e
     JOIN properties p ON p.id = e.property_id
     WHERE e.payer_id = $1 OR e.payee_id = $1
     ORDER BY e.created_at DESC`,
    [req.user!.id]
  );
  res.json(result.rows);
});

router.post('/', authMiddleware, async (req: Request, res: Response) => {
  const { propertyId, payeeId, amountUsd } = req.body;
  const rateResult = await query('SELECT rate FROM exchange_rates ORDER BY fetched_at DESC LIMIT 1');
  const rate = rateResult.rows[0]?.rate || 2800;

  const result = await query(
    `INSERT INTO escrow_transactions (property_id, payer_id, payee_id, amount_usd, amount_cdf, status, current_step)
     VALUES ($1, $2, $3, $4, $5, 'initiated', 1) RETURNING *`,
    [propertyId, req.user!.id, payeeId, amountUsd, amountUsd * rate]
  );
  res.status(201).json(result.rows[0]);
});

router.post('/:id/advance', authMiddleware, async (req: Request, res: Response) => {
  const escrow = await query('SELECT * FROM escrow_transactions WHERE id = $1', [req.params.id]);
  if (escrow.rows.length === 0) {
    res.status(404).json({ error: 'Transaction introuvable' });
    return;
  }

  const tx = escrow.rows[0];
  const step = tx.current_step as number;
  if (step >= 5) {
    res.json(tx);
    return;
  }

  const nextStep = step + 1;
  const nextStatus = ESCROW_STEPS[nextStep - 1] || 'released';

  const result = await query(
    `UPDATE escrow_transactions SET current_step = $1, status = $2, updated_at = NOW()
     WHERE id = $3 RETURNING *`,
    [nextStep, nextStatus, req.params.id]
  );
  res.json(result.rows[0]);
});

export default router;
