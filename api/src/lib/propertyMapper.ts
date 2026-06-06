export function mapProperty(row: Record<string, unknown>) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    propertyType: row.property_type,
    listingType: row.listing_type,
    commune: row.commune,
    addressDetail: row.address_detail,
    lat: row.lat,
    lng: row.lng,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    areaSqm: row.area_sqm,
    priceUsd: parseFloat(String(row.price_usd)),
    priceCdf: row.price_cdf ? parseFloat(String(row.price_cdf)) : null,
    amenities: row.amenities,
    status: row.status,
    verificationBadge: row.verification_badge,
    emoji: row.emoji,
    viewCount: row.view_count,
    owner: row.owner_name
      ? { id: row.owner_id, name: row.owner_name, initials: row.owner_initials, rating: row.owner_rating }
      : undefined,
    createdAt: row.created_at,
  };
}

export const SELECT_PROPERTY = `
  SELECT p.*,
    ST_Y(p.location::geometry) AS lat,
    ST_X(p.location::geometry) AS lng,
    u.full_name AS owner_name,
    u.avatar_initials AS owner_initials,
    u.rating AS owner_rating
  FROM properties p
  LEFT JOIN users u ON u.id = p.owner_id
`;
