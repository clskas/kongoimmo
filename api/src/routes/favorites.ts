import { Router, Request, Response } from 'express';
import { query } from '../db';
import { authMiddleware } from '../middleware/auth';
import { validateBody, favoriteSchema } from '../lib/validation';
import { mapProperty } from '../lib/propertyMapper';

const router = Router();

const SELECT_FAVORITE = `
  SELECT p.*,
    ST_Y(p.location::geometry) AS lat,
    ST_X(p.location::geometry) AS lng,
    u.full_name AS owner_name,
    u.avatar_initials AS owner_initials,
    u.rating AS owner_rating,
    f.created_at AS favorited_at
  FROM favorites f
  JOIN properties p ON p.id = f.property_id
  LEFT JOIN users u ON u.id = p.owner_id
`;

router.get('/', authMiddleware, async (req: Request, res: Response) => {
  const result = await query(
    `${SELECT_FAVORITE} WHERE f.user_id = $1 ORDER BY f.created_at DESC`,
    [req.user!.id]
  );
  res.json(result.rows.map(mapProperty));
});

router.post('/', authMiddleware, validateBody(favoriteSchema), async (req: Request, res: Response) => {
  const { propertyId } = req.body;
  try {
    await query(
      'INSERT INTO favorites (user_id, property_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [req.user!.id, propertyId]
    );
    res.status(201).json({ message: 'Ajouté aux favoris' });
  } catch {
    res.status(400).json({ error: 'Erreur favori' });
  }
});

router.delete('/:propertyId', authMiddleware, async (req: Request, res: Response) => {
  await query('DELETE FROM favorites WHERE user_id = $1 AND property_id = $2', [
    req.user!.id,
    req.params.propertyId,
  ]);
  res.json({ message: 'Retiré des favoris' });
});

export default router;
