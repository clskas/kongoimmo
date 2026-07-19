import {
  Controller, Post, Delete, UseInterceptors, UploadedFile, Req, UseGuards,
  BadRequestException, Param, Body,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { v4 as uuid } from 'uuid';
import { AuthGuard } from '../auth/auth.guard';
import { DatabaseService } from '../database/database.service';
import { Request } from 'express';

const UPLOADS_DIR = join(__dirname, '../../uploads');
if (!existsSync(UPLOADS_DIR)) mkdirSync(UPLOADS_DIR, { recursive: true });

@Controller('uploads')
export class UploadsController {
  constructor(private db: DatabaseService) {}

  @Post()
  @UseGuards(AuthGuard)
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: UPLOADS_DIR,
      filename: (_req, file, cb) => cb(null, `${uuid()}${extname(file.originalname)}`),
    }),
    limits: { fileSize: 10 * 1024 * 1024 },
  }))
  uploadFile(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('Fichier requis');
    return { url: `/uploads/${file.filename}`, filename: file.filename, originalName: file.originalname };
  }

  @Post('property-image')
  @UseGuards(AuthGuard)
  @UseInterceptors(FileInterceptor('image', {
    storage: diskStorage({
      destination: UPLOADS_DIR,
      filename: (_req, file, cb) => cb(null, `${uuid()}${extname(file.originalname) || '.jpg'}`),
    }),
    limits: { fileSize: 10 * 1024 * 1024 },
  }))
  async uploadPropertyImage(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: { propertyId?: string },
    @Req() req: Request,
  ) {
    if (!file) throw new BadRequestException('Fichier requis');
    const propertyId = body.propertyId;
    if (!propertyId) throw new BadRequestException('propertyId requis');

    const prop = await this.db.query(
      'SELECT id FROM properties WHERE id = $1 AND owner_id = $2',
      [propertyId, (req as any).user.id]
    );
    if (prop.rows.length === 0) throw new BadRequestException('Bien introuvable ou non autorisé');

    const url = `/uploads/${file.filename}`;
    const image = await this.db.query(
      `INSERT INTO property_images (property_id, url) VALUES ($1, $2) RETURNING *`,
      [propertyId, url]
    );
    return { url, image: image.rows[0] };
  }
}
