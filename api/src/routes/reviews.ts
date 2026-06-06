import { Router, Request, Response } from 'express';
import { query } from '../db';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.post('/', authMiddleware, async (req: Request, res: Response) => {
  const { revieweeId, propertyId, rating, comment } = req.body;
  const result = await query(
    `INSERT INTO reviews (reviewer_id, reviewee_id, property_id, rating, comment)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [req.user!.id, revieweeId, propertyId, rating, comment]
  );

  await query(
    `UPDATE users SET
      rating = (SELECT AVG(rating)::decimal(2,1) FROM reviews WHERE reviewee_id = $1),
      review_count = (SELECT COUNT(*) FROM reviews WHERE reviewee_id = $1)
     WHERE id = $1`,
    [revieweeId]
  );

  res.status(201).json(result.rows[0]);
});

router.get('/user/:userId', async (req: Request, res: Response) => {
  const result = await query(
    `SELECT r.*, u.full_name AS reviewer_name
     FROM reviews r JOIN users u ON u.id = r.reviewer_id
     WHERE r.reviewee_id = $1 ORDER BY r.created_at DESC`,
    [req.params.userId]
  );
  res.json(result.rows);
});

export default router;
