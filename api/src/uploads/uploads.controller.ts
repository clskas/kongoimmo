import {
  Controller, Post, UseInterceptors, UploadedFiles, Req, UseGuards,
  BadRequestException, Body,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { v4 as uuid } from 'uuid';
import { AuthGuard } from '../auth/auth.guard';
import { DatabaseService } from '../database/database.service';
import { Request } from 'express';

const UPLOADS_DIR = join(__dirname, '../../uploads');
if (!existsSync(UPLOADS_DIR)) mkdirSync(UPLOADS_DIR, { recursive: true });

const IMAGE_MIMES = new Set([
  'image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif',
]);
const VIDEO_MIMES = new Set([
  'video/mp4', 'video/quicktime', 'video/webm', 'video/x-msvideo', 'video/3gpp',
]);
const IMAGE_MAX = 10 * 1024 * 1024;   // 10 MB
const VIDEO_MAX = 100 * 1024 * 1024;  // 100 MB

function mediaTypeFromMime(mime: string, filename: string): 'image' | 'video' {
  const lower = (mime || '').toLowerCase();
  if (IMAGE_MIMES.has(lower) || lower.startsWith('image/')) return 'image';
  if (VIDEO_MIMES.has(lower) || lower.startsWith('video/')) return 'video';
  const ext = extname(filename).toLowerCase();
  if (['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext)) return 'image';
  if (['.mp4', '.mov', '.webm', '.avi', '.3gp'].includes(ext)) return 'video';
  throw new BadRequestException('Type de fichier non supporté (image ou vidéo uniquement)');
}

const propertyMediaMulter = {
  storage: diskStorage({
    destination: UPLOADS_DIR,
    filename: (_req, file, cb) => {
      const ext = extname(file.originalname) || (file.mimetype?.startsWith('video/') ? '.mp4' : '.jpg');
      cb(null, `${uuid()}${ext}`);
    },
  }),
  limits: { fileSize: VIDEO_MAX },
  fileFilter: (_req: any, file: Express.Multer.File, cb: (error: Error | null, acceptFile: boolean) => void) => {
    try {
      mediaTypeFromMime(file.mimetype, file.originalname);
      cb(null, true);
    } catch (e) {
      cb(e as Error, false);
    }
  },
};

@Controller('uploads')
export class UploadsController {
  constructor(private db: DatabaseService) {}

  @Post()
  @UseGuards(AuthGuard)
  @UseInterceptors(FileFieldsInterceptor([{ name: 'file', maxCount: 1 }], {
    storage: diskStorage({
      destination: UPLOADS_DIR,
      filename: (_req, file, cb) => cb(null, `${uuid()}${extname(file.originalname)}`),
    }),
    limits: { fileSize: IMAGE_MAX },
  }))
  uploadFile(@UploadedFiles() files: { file?: Express.Multer.File[] }) {
    const file = files?.file?.[0];
    if (!file) throw new BadRequestException('Fichier requis');
    return { url: `/uploads/${file.filename}`, filename: file.filename, originalName: file.originalname };
  }

  /** Upload photo ou vidéo d'un bien (maisons, parcelles, etc.) */
  @Post(['property-media', 'property-image'])
  @UseGuards(AuthGuard)
  @UseInterceptors(FileFieldsInterceptor(
    [{ name: 'file', maxCount: 1 }, { name: 'image', maxCount: 1 }, { name: 'video', maxCount: 1 }],
    propertyMediaMulter,
  ))
  async uploadPropertyMedia(
    @UploadedFiles() files: { file?: Express.Multer.File[]; image?: Express.Multer.File[]; video?: Express.Multer.File[] },
    @Body() body: { propertyId?: string; sortOrder?: string; durationSeconds?: string },
    @Req() req: Request,
  ) {
    const file = files?.file?.[0] || files?.image?.[0] || files?.video?.[0];
    if (!file) throw new BadRequestException('Fichier requis (champ file, image ou video)');

    const propertyId = body.propertyId;
    if (!propertyId) throw new BadRequestException('propertyId requis');

    const mediaType = mediaTypeFromMime(file.mimetype, file.originalname);
    if (mediaType === 'image' && file.size > IMAGE_MAX) {
      throw new BadRequestException('Image trop volumineuse (max 10 Mo)');
    }
    if (mediaType === 'video' && file.size > VIDEO_MAX) {
      throw new BadRequestException('Vidéo trop volumineuse (max 100 Mo)');
    }

    const prop = await this.db.query(
      'SELECT id FROM properties WHERE id = $1 AND owner_id = $2',
      [propertyId, (req as any).user.id],
    );
    if (prop.rows.length === 0) throw new BadRequestException('Bien introuvable ou non autorisé');

    const url = `/uploads/${file.filename}`;
    const sortOrder = body.sortOrder != null ? parseInt(body.sortOrder, 10) || 0 : 0;
    const durationSeconds = body.durationSeconds != null
      ? parseInt(body.durationSeconds, 10) || null
      : null;

    const image = await this.db.query(
      `INSERT INTO property_images
        (property_id, url, media_type, mime_type, duration_seconds, file_size_bytes, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [propertyId, url, mediaType, file.mimetype || null, durationSeconds, file.size, sortOrder],
    );

    return {
      url,
      mediaType,
      mimeType: file.mimetype,
      fileSizeBytes: file.size,
      image: image.rows[0],
    };
  }
}
