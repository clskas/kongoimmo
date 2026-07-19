import { Controller, Get, Post, Put, Delete, Param, Body, Query, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { DatabaseService } from '../database/database.service';

@Controller('visits')
export class VisitsController {
  constructor(private db: DatabaseService) {}

  @Get('slots')
  async getSlots(@Query('propertyId') propertyId?: string, @Query('date') date?: string) {
    const conditions: string[] = [];
    const params: unknown[] = [];
    let idx = 1;
    if (propertyId) { conditions.push(`property_id = $${idx++}`); params.push(propertyId); }
    if (date) { conditions.push(`date = $${idx++}`); params.push(date); }
    const where = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';
    const result = await this.db.query(
      `SELECT s.*, (SELECT json_agg(json_build_object('id', vb.id, 'visitor_name', u.full_name, 'status', vb.status, 'message', vb.message))
        FROM visit_bookings vb LEFT JOIN users u ON u.id = vb.visitor_id WHERE vb.slot_id = s.id) AS bookings
       FROM visit_slots s ${where} ORDER BY s.date, s.start_time`,
      params
    );
    return result.rows;
  }

  @Get('my-slots')
  @UseGuards(AuthGuard)
  async getMySlots(@Req() req: Request) {
    const result = await this.db.query(
      `SELECT s.*, p.title AS property_title, p.emoji,
        (SELECT json_agg(json_build_object('id', vb.id, 'visitor_name', u.full_name, 'status', vb.status, 'message', vb.message))
         FROM visit_bookings vb LEFT JOIN users u ON u.id = vb.visitor_id WHERE vb.slot_id = s.id) AS bookings
       FROM visit_slots s JOIN properties p ON p.id = s.property_id
       WHERE s.owner_id = $1 ORDER BY s.date, s.start_time`,
      [(req as any).user.id]
    );
    return result.rows;
  }

  @Post('slots')
  @UseGuards(AuthGuard)
  async createSlot(@Body() body: any, @Req() req: Request) {
    const { propertyId, date, startTime, endTime, maxVisitors } = body;
    const result = await this.db.query(
      `INSERT INTO visit_slots (property_id, owner_id, date, start_time, end_time, max_visitors)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [propertyId, (req as any).user.id, date, startTime, endTime, maxVisitors || 1]
    );
    return result.rows[0];
  }

  @Delete('slots/:id')
  @UseGuards(AuthGuard)
  async deleteSlot(@Param('id') id: string, @Req() req: Request) {
    const slot = await this.db.query('SELECT * FROM visit_slots WHERE id = $1 AND owner_id = $2',
      [id, (req as any).user.id]);
    if (slot.rows.length === 0) return { error: 'Créneau introuvable' };
    const hasActive = await this.db.query(
      "SELECT 1 FROM visit_bookings WHERE slot_id = $1 AND status IN ('pending','accepted')",
      [id]
    );
    if (hasActive.rows.length > 0) return { error: 'Impossible de supprimer un créneau avec des réservations actives' };
    await this.db.query('DELETE FROM visit_slots WHERE id = $1', [id]);
    return { ok: true };
  }

  @Post('bookings')
  @UseGuards(AuthGuard)
  async bookSlot(@Body() body: any, @Req() req: Request) {
    const { slotId, message } = body;
    const result = await this.db.query(
      `INSERT INTO visit_bookings (slot_id, visitor_id, status, message) VALUES ($1, $2, 'pending', $3) RETURNING *`,
      [slotId, (req as any).user.id, message || null]
    );
    return result.rows[0];
  }

  @Get('my-bookings')
  @UseGuards(AuthGuard)
  async getMyBookings(@Req() req: Request) {
    const result = await this.db.query(
      `SELECT vb.*, s.date, s.start_time, s.end_time, p.title AS property_title, p.emoji
       FROM visit_bookings vb JOIN visit_slots s ON s.id = vb.slot_id
       JOIN properties p ON p.id = s.property_id
       WHERE vb.visitor_id = $1 ORDER BY s.date DESC`,
      [(req as any).user.id]
    );
    return result.rows;
  }

  @Put('bookings/:id/status')
  @UseGuards(AuthGuard)
  async updateBookingStatus(@Param('id') id: string, @Body() body: any, @Req() req: Request) {
    const { status } = body;
    if (!['accepted', 'cancelled', 'completed'].includes(status)) return { error: 'Statut invalide' };
    const booking = await this.db.query(
      `SELECT vb.*, s.owner_id FROM visit_bookings vb JOIN visit_slots s ON s.id = vb.slot_id WHERE vb.id = $1`,
      [id]
    );
    if (booking.rows.length === 0) return { error: 'Réservation introuvable' };
    const b = booking.rows[0];
    if (b.visitor_id === (req as any).user.id && status === 'cancelled') {
      const result = await this.db.query(
        'UPDATE visit_bookings SET status = $1 WHERE id = $2 RETURNING *', [status, id]
      );
      return result.rows[0];
    }
    if (b.owner_id === (req as any).user.id && ['accepted', 'completed'].includes(status)) {
      const result = await this.db.query(
        'UPDATE visit_bookings SET status = $1 WHERE id = $2 RETURNING *', [status, id]
      );
      return result.rows[0];
    }
    return { error: 'Non autorisé' };
  }
}
