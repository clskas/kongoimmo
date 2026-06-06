import { Router, Request, Response } from 'express';
import { query } from '../db';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.post('/identity', authMiddleware, async (req: Request, res: Response) => {
  const { documentUrl } = req.body;
  const result = await query(
    `INSERT INTO verifications (user_id, type, status, document_url)
     VALUES ($1, 'identity', 'pending', $2) RETURNING *`,
    [req.user!.id, documentUrl || 'mock://cni-upload.jpg']
  );

  // Mock auto-approve in dev after creation
  if (process.env.OTP_MOCK !== 'false') {
    await query(
      `UPDATE verifications SET status = 'approved', reviewed_at = NOW() WHERE id = $1`,
      [result.rows[0].id]
    );
    await query(`UPDATE users SET trust_level = '1' WHERE id = $1`, [req.user!.id]);
  }

  res.status(201).json({ message: 'Vérification identité soumise', verification: result.rows[0] });
});

router.post('/property', authMiddleware, async (req: Request, res: Response) => {
  const { propertyId, documentUrl } = req.body;
  const result = await query(
    `INSERT INTO verifications (user_id, property_id, type, status, document_url)
     VALUES ($1, $2, 'property_title', 'pending', $3) RETURNING *`,
    [req.user!.id, propertyId, documentUrl || 'mock://title-deed.pdf']
  );

  if (process.env.OTP_MOCK !== 'false') {
    await query(`UPDATE verifications SET status = 'approved', reviewed_at = NOW() WHERE id = $1`, [result.rows[0].id]);
    await query(`UPDATE properties SET verification_badge = 'certified' WHERE id = $1`, [propertyId]);
    await query(`UPDATE users SET trust_level = '2' WHERE id = $1`, [req.user!.id]);
  }

  res.status(201).json({ message: 'Vérification bien soumise', verification: result.rows[0] });
});

router.get('/me', authMiddleware, async (req: Request, res: Response) => {
  const user = await query('SELECT trust_level FROM users WHERE id = $1', [req.user!.id]);
  const verifications = await query(
    'SELECT * FROM verifications WHERE user_id = $1 ORDER BY created_at DESC',
    [req.user!.id]
  );
  res.json({ trustLevel: parseInt(user.rows[0]?.trust_level || '0'), verifications: verifications.rows });
});

export default router;
