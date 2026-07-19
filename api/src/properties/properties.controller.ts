import { Controller, Get, Post, Put, Delete, Param, Body, Query, Req, UseGuards, BadRequestException } from '@nestjs/common';
import { Request } from 'express';
import { AuthGuard, OptionalAuthGuard } from '../auth/auth.guard';
import { DatabaseService } from '../database/database.service';

function mapProperty(row: any) {
  return {
    id: row.id, title: row.title, description: row.description,
    propertyType: row.property_type, listingType: row.listing_type,
    commune: row.commune, addressDetail: row.address_detail,
    lat: row.lat != null ? parseFloat(row.lat) : null,
    lng: row.lng != null ? parseFloat(row.lng) : null,
    bedrooms: row.bedrooms, bathrooms: row.bathrooms,
    areaSqm: row.area_sqm, priceUsd: parseFloat(row.price_usd),
    priceCdf: row.price_cdf ? parseFloat(row.price_cdf) : null,
    amenities: row.amenities, status: row.status,
    verificationBadge: row.verification_badge, emoji: row.emoji,
    viewCount: row.view_count,
    owner: row.owner_name
      ? { id: row.owner_id, name: row.owner_name, initials: row.owner_initials, rating: row.owner_rating }
      : undefined,
    createdAt: row.created_at,
  };
}

/** Works without PostGIS (SmarterASP / vanilla PG). Distance in meters via Haversine. */
const SELECT_PROPERTY = `
  SELECT p.*,
    p.lat AS lat, p.lng AS lng,
    u.full_name AS owner_name, u.avatar_initials AS owner_initials, u.rating AS owner_rating
  FROM properties p LEFT JOIN users u ON u.id = p.owner_id
`;

const HAVERSINE_M = `
  (6371000 * acos(
    LEAST(1.0, GREATEST(-1.0,
      cos(radians($LAT)) * cos(radians(p.lat)) * cos(radians(p.lng) - radians($LNG))
      + sin(radians($LAT)) * sin(radians(p.lat))
    ))
  ))
`;

const VALID_SORTS: Record<string, string> = {
  price_asc: 'p.price_usd ASC',
  price_desc: 'p.price_usd DESC',
  date: 'p.created_at DESC',
  date_asc: 'p.created_at ASC',
  rating: 'u.rating DESC NULLS LAST',
  views: 'p.view_count DESC',
  bedrooms: 'p.bedrooms DESC',
};

@Controller('properties')
export class PropertiesController {
  constructor(private db: DatabaseService) {}

  @Get()
  @UseGuards(OptionalAuthGuard)
  async findAll(@Query() query: any, @Req() req: Request) {
    const { commune, type, listingType, budgetMax, budgetMin, bedrooms, amenities, verified } = query;
    const page = Math.max(1, parseInt(query.page || '1'));
    const limit = Math.min(100, Math.max(1, parseInt(query.limit || '20')));
    const offset = (page - 1) * limit;
    const sort = VALID_SORTS[query.sort as string] || 'p.created_at DESC';

    const conditions: string[] = ["p.status = 'active'"];
    const params: unknown[] = [];
    let idx = 1;

    if (commune) { conditions.push(`p.commune ILIKE $${idx++}`); params.push(`%${String(commune)}%`); }
    if (type) { conditions.push(`p.property_type = $${idx++}`); params.push(type); }
    if (listingType) { conditions.push(`p.listing_type = $${idx++}`); params.push(listingType); }
    if (budgetMin) { conditions.push(`p.price_usd >= $${idx++}`); params.push(parseFloat(String(budgetMin))); }
    if (budgetMax) { conditions.push(`p.price_usd <= $${idx++}`); params.push(parseFloat(String(budgetMax))); }
    if (bedrooms) { conditions.push(`p.bedrooms >= $${idx++}`); params.push(parseInt(String(bedrooms), 10)); }
    if (amenities) { conditions.push(`p.amenities @> $${idx++}`); params.push(String(amenities).split(',')); }
    if (verified === 'true') { conditions.push(`p.verification_badge = 'certified'`); }

    const where = conditions.join(' AND ');
    const countResult = await this.db.query(`SELECT COUNT(*)::text AS count FROM properties p WHERE ${where}`, params);
    const total = parseInt(countResult.rows[0].count, 10);

    const result = await this.db.query(
      `${SELECT_PROPERTY} WHERE ${where} ORDER BY ${sort} LIMIT $${idx++} OFFSET $${idx}`,
      [...params, limit, offset]
    );
    return { data: result.rows.map(mapProperty), page, limit, total, totalPages: Math.ceil(total / limit) || 1 };
  }

  @Get('nearby')
  async findNearby(@Query() query: any) {
    const lat = parseFloat(query.lat);
    const lng = parseFloat(query.lng);
    const radius = parseFloat(query.radius || 5000);
    if (isNaN(lat) || isNaN(lng)) {
      throw new BadRequestException('lat et lng requis');
    }
    const distSql = HAVERSINE_M.replace(/\$LAT/g, '$2').replace(/\$LNG/g, '$1');
    const result = await this.db.query(
      `${SELECT_PROPERTY} WHERE p.status = 'active'
       AND ${distSql} <= $3
       ORDER BY ${distSql}`,
      [lng, lat, radius]
    );
    return result.rows.map(mapProperty);
  }

  @Get('recommended')
  @UseGuards(OptionalAuthGuard)
  async recommended(@Query() query: any, @Req() req: Request) {
    try {
      const limit = Math.min(20, Math.max(1, parseInt(query.limit || '6')));
      const userId = (req as any).user?.id;
      if (userId) {
        const prefs = await this.db.query(
          `SELECT commune, property_type FROM properties WHERE owner_id = $1
           UNION SELECT commune, NULL FROM commune_info LIMIT 1`, [userId]
        );
        if (prefs.rows.length > 0) {
          const pref = prefs.rows[0];
          const result = await this.db.query(
            `${SELECT_PROPERTY} WHERE p.status = 'active'
             AND p.id NOT IN (SELECT property_id FROM favorites WHERE user_id = $1)
             AND p.owner_id != $1
             AND (p.commune = $2 OR p.property_type = $3 OR p.verification_badge = 'certified')
             ORDER BY p.view_count DESC, u.rating DESC NULLS LAST LIMIT $4`,
            [userId, pref.commune, pref.property_type || 'apartment', limit]
          );
          return result.rows.map(mapProperty);
        }
      }
      const result = await this.db.query(
        `${SELECT_PROPERTY} WHERE p.status = 'active'
         ORDER BY p.view_count DESC, u.rating DESC NULLS LAST LIMIT $1`,
        [limit]
      );
      return result.rows.map(mapProperty);
    } catch (e) {
      return { error: 'Erreur recommandations', data: [] };
    }
  }

  @Get(':id')
  @UseGuards(OptionalAuthGuard)
  async findOne(@Param('id') id: string, @Req() req: Request) {
    const result = await this.db.query(`${SELECT_PROPERTY} WHERE p.id = $1`, [id]);
    if (result.rows.length === 0) return { error: 'Bien introuvable' };
    const property = result.rows[0];
    if (property.status !== 'active') {
      const userId = (req as any).user?.id;
      const role = (req as any).user?.role;
      if (!userId || (property.owner_id !== userId && role !== 'admin')) {
        return { error: 'Bien introuvable' };
      }
    }
    await this.db.query('UPDATE properties SET view_count = view_count + 1 WHERE id = $1', [id]);
    return mapProperty(property);
  }

  @Post()
  @UseGuards(AuthGuard)
  async create(@Body() body: any, @Req() req: Request) {
    const {
      title, description, propertyType, listingType, commune, addressDetail,
      lat, lng, bedrooms, bathrooms, areaSqm, priceUsd, amenities, emoji,
    } = body;
    if (lat == null || lng == null || isNaN(Number(lat)) || isNaN(Number(lng))) {
      throw new BadRequestException('lat et lng requis');
    }
    const rateResult = await this.db.query('SELECT rate FROM exchange_rates ORDER BY fetched_at DESC LIMIT 1');
    const rate = rateResult.rows[0]?.rate || 2800;
    const priceCdf = priceUsd * rate;
    const status = (req as any).user.role === 'admin' ? 'active' : 'pending';

    const usePostgis = process.env.USE_POSTGIS !== 'false';
    let result;
    if (usePostgis) {
      try {
        result = await this.db.query(
          `INSERT INTO properties (owner_id, title, description, property_type, listing_type, commune,
            address_detail, location, lat, lng, bedrooms, bathrooms, area_sqm, price_usd, price_cdf, amenities, emoji, status)
           VALUES ($1,$2,$3,$4,$5,$6,$7,ST_SetSRID(ST_MakePoint($8,$9),4326)::geography,$9,$8,$10,$11,$12,$13,$14,$15,$16,$17)
           RETURNING id`,
          [ (req as any).user.id, title, description, propertyType, listingType || 'rent', commune, addressDetail,
            lng, lat, bedrooms || 0, bathrooms || 0, areaSqm, priceUsd, priceCdf, amenities || [], emoji || '\u{1F3E0}', status ]
        );
      } catch {
        result = await this.db.query(
          `INSERT INTO properties (owner_id, title, description, property_type, listing_type, commune,
            address_detail, lat, lng, bedrooms, bathrooms, area_sqm, price_usd, price_cdf, amenities, emoji, status)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
           RETURNING id`,
          [ (req as any).user.id, title, description, propertyType, listingType || 'rent', commune, addressDetail,
            lat, lng, bedrooms || 0, bathrooms || 0, areaSqm, priceUsd, priceCdf, amenities || [], emoji || '\u{1F3E0}', status ]
        );
      }
    } else {
      result = await this.db.query(
        `INSERT INTO properties (owner_id, title, description, property_type, listing_type, commune,
          address_detail, lat, lng, bedrooms, bathrooms, area_sqm, price_usd, price_cdf, amenities, emoji, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
         RETURNING id`,
        [ (req as any).user.id, title, description, propertyType, listingType || 'rent', commune, addressDetail,
          lat, lng, bedrooms || 0, bathrooms || 0, areaSqm, priceUsd, priceCdf, amenities || [], emoji || '\u{1F3E0}', status ]
      );
    }
    await this.db.query(
      `INSERT INTO price_history (property_id, price_usd, price_cdf, changed_by, reason) VALUES ($1, $2, $3, $4, 'creation')`,
      [result.rows[0].id, priceUsd, priceCdf, (req as any).user.id]
    );
    const created = await this.db.query(`${SELECT_PROPERTY} WHERE p.id = $1`, [result.rows[0].id]);
    return mapProperty(created.rows[0]);
  }

  @Put(':id')
  @UseGuards(AuthGuard)
  async update(@Param('id') id: string, @Body() body: any, @Req() req: Request) {
    const check = await this.db.query('SELECT owner_id FROM properties WHERE id = $1', [id]);
    if (check.rows.length === 0) return { error: 'Bien introuvable' };
    const userId = (req as any).user.id;
    const role = (req as any).user.role;
    if (check.rows[0].owner_id !== userId && role !== 'admin') return { error: 'Non autorisé' };

    const { title, description, priceUsd, status, amenities, lat, lng } = body;
    await this.db.query(
      `UPDATE properties SET title = COALESCE($1, title), description = COALESCE($2, description),
        price_usd = COALESCE($3, price_usd), status = COALESCE($4, status),
        amenities = COALESCE($5, amenities),
        lat = COALESCE($6, lat), lng = COALESCE($7, lng),
        updated_at = NOW() WHERE id = $8`,
      [title, description, priceUsd, status, amenities, lat, lng, id]
    );
    if (priceUsd != null) {
      const rateResult = await this.db.query('SELECT rate FROM exchange_rates ORDER BY fetched_at DESC LIMIT 1');
      const rate = rateResult.rows[0]?.rate || 2800;
      await this.db.query(
        `INSERT INTO price_history (property_id, price_usd, price_cdf, changed_by, reason) VALUES ($1, $2, $3, $4, 'update')`,
        [id, priceUsd, priceUsd * rate, userId]
      );
    }
    const updated = await this.db.query(`${SELECT_PROPERTY} WHERE p.id = $1`, [id]);
    return mapProperty(updated.rows[0]);
  }

  @Delete(':id')
  @UseGuards(AuthGuard)
  async remove(@Param('id') id: string, @Req() req: Request) {
    const check = await this.db.query('SELECT owner_id FROM properties WHERE id = $1', [id]);
    if (check.rows.length === 0) return { error: 'Bien introuvable' };
    const userId = (req as any).user.id;
    const role = (req as any).user.role;
    if (check.rows[0].owner_id !== userId && role !== 'admin') return { error: 'Non autorisé' };
    await this.db.query("UPDATE properties SET status = 'archived' WHERE id = $1", [id]);
    return { message: 'Bien archivé' };
  }
}
