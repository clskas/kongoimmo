import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/auth';

const router = Router();

/**
 * Stub Cloudinary — retourne une URL signée mock.
 * En production : brancher le SDK Cloudinary avec CLOUDINARY_* depuis l'env.
 */
router.post('/property-image', authMiddleware, async (req: Request, res: Response) => {
  const { propertyId, filename } = req.body as { propertyId?: string; filename?: string };

  if (!propertyId) {
    res.status(400).json({ error: 'propertyId requis' });
    return;
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || 'kongoimmo-dev';
  const safeName = String(filename || 'photo.jpg').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100);
  const mockUrl = `https://res.cloudinary.com/${cloudName}/image/upload/v1/properties/${propertyId}/${safeName}`;

  res.json({
    message: 'Upload stub — configurez CLOUDINARY_* pour un upload réel',
    url: mockUrl,
    uploadPreset: process.env.CLOUDINARY_UPLOAD_PRESET || 'kongoimmo_unsigned',
    stub: true,
  });
});

export default router;
