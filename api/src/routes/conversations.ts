import { Router, Request, Response } from 'express';
import { query } from '../db';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.get('/', authMiddleware, async (req: Request, res: Response) => {
  const result = await query(
    `SELECT c.*, p.title AS property_title,
      (SELECT body FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) AS last_message
     FROM conversations c
     JOIN conversation_participants cp ON cp.conversation_id = c.id
     LEFT JOIN properties p ON p.id = c.property_id
     WHERE cp.user_id = $1
     ORDER BY c.updated_at DESC`,
    [req.user!.id]
  );
  res.json(result.rows);
});

router.post('/', authMiddleware, async (req: Request, res: Response) => {
  const { propertyId, recipientId } = req.body;
  if (!recipientId) {
    res.status(400).json({ error: 'recipientId requis' });
    return;
  }

  const conv = await query(
    'INSERT INTO conversations (property_id) VALUES ($1) RETURNING id',
    [propertyId || null]
  );
  const convId = conv.rows[0].id;

  await query(
    'INSERT INTO conversation_participants (conversation_id, user_id) VALUES ($1, $2), ($1, $3)',
    [convId, req.user!.id, recipientId]
  );

  res.status(201).json({ id: convId });
});

router.get('/:id/messages', authMiddleware, async (req: Request, res: Response) => {
  const result = await query(
    `SELECT m.*, u.full_name AS sender_name
     FROM messages m
     JOIN users u ON u.id = m.sender_id
     WHERE m.conversation_id = $1
     ORDER BY m.created_at ASC`,
    [req.params.id]
  );
  res.json(result.rows);
});

router.post('/:id/messages', authMiddleware, async (req: Request, res: Response) => {
  const { body } = req.body;
  if (!body) {
    res.status(400).json({ error: 'Message requis' });
    return;
  }

  const result = await query(
    'INSERT INTO messages (conversation_id, sender_id, body) VALUES ($1, $2, $3) RETURNING *',
    [req.params.id, req.user!.id, body]
  );
  await query('UPDATE conversations SET updated_at = NOW() WHERE id = $1', [req.params.id]);
  res.status(201).json(result.rows[0]);
});

export default router;
