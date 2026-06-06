import { Router, Request, Response } from 'express';
import { query } from '../db';
import { authMiddleware, optionalAuth } from '../middleware/auth';
import { validateBody, validateQuery, propertyCreateSchema, paginationSchema } from '../lib/validation';
import { publicCache } from '../middleware/cacheHeaders';
import { mapProperty, SELECT_PROPERTY } from '../lib/propertyMapper';

const router = Router();

router.get('/', optionalAuth, publicCache(60), validateQuery(paginationSchema), async (req: Request, res: Response) => {
  const { commune, type, listingType, budgetMax, bedrooms, amenities, verified } = req.query;
  const { page, limit } = (req as Request & { validatedQuery: { page: number; limit: number } }).validatedQuery;
  const offset = (page - 1) * limit;

  const conditions: string[] = ["p.status = 'active'"];
  const params: unknown[] = [];
  let idx = 1;

  if (commune) {
    conditions.push(`p.commune ILIKE $${idx++}`);
    params.push(`%${String(commune).slice(0, 100)}%`);
  }
  if (type) {
    conditions.push(`p.property_type = $${idx++}`);
    params.push(type);
  }
  if (listingType) {
    conditions.push(`p.listing_type = $${idx++}`);
    params.push(listingType === 'Location' ? 'rent' : listingType === 'Vente' ? 'sale' : listingType);
  }
  if (budgetMax) {
    conditions.push(`p.price_usd <= $${idx++}`);
    params.push(parseFloat(String(budgetMax)));
  }
  if (bedrooms) {
    conditions.push(`p.bedrooms >= $${idx++}`);
    params.push(parseInt(String(bedrooms), 10));
  }
  if (amenities) {
    const list = String(amenities).split(',').slice(0, 30);
    conditions.push(`p.amenities @> $${idx++}`);
    params.push(list);
  }
  if (verified === 'true') {
    conditions.push(`p.verification_badge = 'certified'`);
  }

  const where = conditions.join(' AND ');
  const countResult = await query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM properties p WHERE ${where}`,
    params
  );
  const total = parseInt(countResult.rows[0].count, 10);

  const listParams = [...params, limit, offset];
  const result = await query(
    `${SELECT_PROPERTY} WHERE ${where} ORDER BY p.created_at DESC LIMIT $${idx++} OFFSET $${idx}`,
    listParams
  );

  res.json({
    data: result.rows.map(mapProperty),
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit) || 1,
  });
});

router.get('/nearby', publicCache(60), async (req: Request, res: Response) => {
  const lat = parseFloat(String(req.query.lat));
  const lng = parseFloat(String(req.query.lng));
  const radius = parseFloat(String(req.query.radius || 5000));

  if (isNaN(lat) || isNaN(lng)) {
    res.status(400).json({ error: 'lat et lng requis' });
    return;
  }

  const result = await query(
    `${SELECT_PROPERTY}
     WHERE p.status = 'active'
       AND ST_DWithin(p.location, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, $3)
     ORDER BY ST_Distance(p.location, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography)`,
    [lng, lat, radius]
  );
  res.json(result.rows.map(mapProperty));
});

router.get('/:id', publicCache(120), async (req: Request, res: Response) => {
  const result = await query(`${SELECT_PROPERTY} WHERE p.id = $1`, [req.params.id]);
  if (result.rows.length === 0) {
    res.status(404).json({ error: 'Bien introuvable' });
    return;
  }
  await query('UPDATE properties SET view_count = view_count + 1 WHERE id = $1', [req.params.id]);
  res.json(mapProperty(result.rows[0]));
});

router.post('/', authMiddleware, validateBody(propertyCreateSchema), async (req: Request, res: Response) => {
  const {
    title, description, propertyType, listingType, commune, addressDetail,
    lat, lng, bedrooms, bathrooms, areaSqm, priceUsd, amenities, emoji,
  } = req.body;

  const rateResult = await query('SELECT rate FROM exchange_rates ORDER BY fetched_at DESC LIMIT 1');
  const rate = rateResult.rows[0]?.rate || 2800;
  const priceCdf = priceUsd * rate;

  const result = await query(
    `INSERT INTO properties (owner_id, title, description, property_type, listing_type, commune,
      address_detail, location, bedrooms, bathrooms, area_sqm, price_usd, price_cdf, amenities, emoji)
     VALUES ($1,$2,$3,$4,$5,$6,$7, ST_SetSRID(ST_MakePoint($8,$9),4326)::geography, $10,$11,$12,$13,$14,$15,$16)
     RETURNING id`,
    [
      req.user!.id, title, description, propertyType, listingType || 'rent', commune, addressDetail,
      lng, lat, bedrooms || 0, bathrooms || 0, areaSqm, priceUsd, priceCdf, amenities || [], emoji || '🏠',
    ]
  );

  const created = await query(`${SELECT_PROPERTY} WHERE p.id = $1`, [result.rows[0].id]);
  res.status(201).json(mapProperty(created.rows[0]));
});

router.put('/:id', authMiddleware, async (req: Request, res: Response) => {
  const { title, description, priceUsd, status, amenities } = req.body;
  const check = await query('SELECT owner_id FROM properties WHERE id = $1', [req.params.id]);
  if (check.rows.length === 0) {
    res.status(404).json({ error: 'Bien introuvable' });
    return;
  }
  if (check.rows[0].owner_id !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Non autorisé' });
    return;
  }

  await query(
    `UPDATE properties SET
      title = COALESCE($1, title),
      description = COALESCE($2, description),
      price_usd = COALESCE($3, price_usd),
      status = COALESCE($4, status),
      amenities = COALESCE($5, amenities),
      updated_at = NOW()
     WHERE id = $6`,
    [title, description, priceUsd, status, amenities, req.params.id]
  );

  const updated = await query(`${SELECT_PROPERTY} WHERE p.id = $1`, [req.params.id]);
  res.json(mapProperty(updated.rows[0]));
});

router.delete('/:id', authMiddleware, async (req: Request, res: Response) => {
  const check = await query('SELECT owner_id FROM properties WHERE id = $1', [req.params.id]);
  if (check.rows.length === 0) {
    res.status(404).json({ error: 'Bien introuvable' });
    return;
  }
  if (check.rows[0].owner_id !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Non autorisé' });
    return;
  }
  await query("UPDATE properties SET status = 'archived' WHERE id = $1", [req.params.id]);
  res.json({ message: 'Bien archivé' });
});

export default router;
