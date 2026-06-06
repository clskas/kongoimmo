import { Router, Request, Response } from 'express';
import { query } from '../db';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.post('/', authMiddleware, async (req: Request, res: Response) => {
  const { propertyId, reportedUserId, reason, description } = req.body;
  const result = await query(
    `INSERT INTO reports (reporter_id, property_id, reported_user_id, reason, description)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [req.user!.id, propertyId, reportedUserId, reason || 'fraud', description]
  );
  res.status(201).json({ message: 'Signalement enregistré', report: result.rows[0] });
});

export default router;
