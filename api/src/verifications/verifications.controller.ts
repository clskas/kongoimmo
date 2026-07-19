import { Controller, Post, Get, Body, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { DatabaseService } from '../database/database.service';

/** Prod : auto-approve OFF sauf OTP_MOCK=true. Dev : ON sauf OTP_MOCK=false. */
function isVerificationMockEnabled(): boolean {
  return process.env.NODE_ENV === 'production'
    ? process.env.OTP_MOCK === 'true'
    : process.env.OTP_MOCK !== 'false';
}

@Controller('verifications')
export class VerificationsController {
  constructor(private db: DatabaseService) {}

  @Get('me')
  @UseGuards(AuthGuard)
  async getMyVerifications(@Req() req: Request) {
    const result = await this.db.query(
      `SELECT id, user_id, type, status, document_url, notes, created_at, reviewed_at
       FROM verifications WHERE user_id = $1 ORDER BY created_at DESC`,
      [(req as any).user.id]
    );
    const userResult = await this.db.query('SELECT trust_level FROM users WHERE id = $1', [(req as any).user.id]);
    return { verifications: result.rows, trustLevel: parseInt(userResult.rows[0]?.trust_level || '0', 10) };
  }

  @Post('identity')
  @UseGuards(AuthGuard)
  async submitIdentity(@Body() body: any, @Req() req: Request) {
    const { documentUrl } = body;
    const result = await this.db.query(
      `INSERT INTO verifications (user_id, type, status, document_url) VALUES ($1, 'identity', 'pending', $2) RETURNING *`,
      [(req as any).user.id, documentUrl || 'mock://cni-upload.jpg']
    );
    if (isVerificationMockEnabled()) {
      await this.db.query('UPDATE verifications SET status = $1, reviewed_at = NOW() WHERE id = $2',
        ['approved', result.rows[0].id]);
      await this.db.query("UPDATE users SET trust_level = '1' WHERE id = $1", [(req as any).user.id]);
      result.rows[0].status = 'approved';
    }
    return { message: 'Vérification identité soumise', verification: result.rows[0] };
  }

  @Post('property')
  @UseGuards(AuthGuard)
  async submitProperty(@Body() body: any, @Req() req: Request) {
    const { propertyId, documentUrl } = body;
    if (!propertyId) return { error: 'propertyId requis' };
    const result = await this.db.query(
      `INSERT INTO verifications (user_id, property_id, type, status, document_url)
       VALUES ($1, $2, 'property_title', 'pending', $3) RETURNING *`,
      [(req as any).user.id, propertyId, documentUrl || 'mock://title-deed.jpg']
    );
    if (isVerificationMockEnabled()) {
      await this.db.query(
        'UPDATE verifications SET status = $1, reviewed_at = NOW() WHERE id = $2',
        ['approved', result.rows[0].id]
      );
      await this.db.query(
        "UPDATE properties SET verification_badge = 'certified' WHERE id = $1",
        [propertyId]
      );
      result.rows[0].status = 'approved';
    }
    return { message: 'Vérification bien / titre de propriété soumise', verification: result.rows[0] };
  }
}
