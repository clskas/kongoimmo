import request from 'supertest';
import { createApp } from '../../src/app';
import { authHeader, tokenForSeedUser } from '../helpers/auth';

const app = createApp();

describe('Régression — Dashboard', () => {
  it('dashboard propriétaire retourne revenus et biens', async () => {
    const token = tokenForSeedUser('owner');
    const res = await request(app)
      .get('/dashboard/owner')
      .set(authHeader(token))
      .expect(200);

    expect(res.body).toHaveProperty('monthlyRevenue');
    expect(res.body).toHaveProperty('occupancyRate');
    expect(res.body.properties).toBeInstanceOf(Array);
    expect(res.body.properties.length).toBeGreaterThan(0);
  });

  it('dashboard agence retourne portefeuille Immo Congo', async () => {
    const token = tokenForSeedUser('agency');
    const res = await request(app)
      .get('/dashboard/agency')
      .set(authHeader(token))
      .expect(200);

    expect(res.body.companyName).toBe('Immo Congo SARL');
    expect(res.body.partnerTier).toBe('gold');
    expect(res.body.portfolioCount).toBe(47);
    expect(res.body.recentProperties).toBeInstanceOf(Array);
  });

  it('refuse l\'accès sans auth', async () => {
    await request(app).get('/dashboard/owner').expect(401);
    await request(app).get('/dashboard/agency').expect(401);
  });
});
