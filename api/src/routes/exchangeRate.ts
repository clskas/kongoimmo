import { Router, Request, Response } from 'express';
import { query } from '../db';
import { publicCache } from '../middleware/cacheHeaders';

const router = Router();

router.get('/', publicCache(300), async (_req: Request, res: Response) => {
  const result = await query(
    'SELECT rate, source, fetched_at FROM exchange_rates ORDER BY fetched_at DESC LIMIT 1'
  );
  const rate = result.rows[0]?.rate || 2800;
  res.json({
    from: 'USD',
    to: 'CDF',
    rate: parseFloat(rate),
    source: 'BCC (mock)',
    fetchedAt: result.rows[0]?.fetched_at || new Date().toISOString(),
  });
});

export default router;
