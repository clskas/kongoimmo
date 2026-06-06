import request from 'supertest';
import { createApp } from '../../src/app';

const app = createApp();

describe('Régression — Exchange rate', () => {
  it('GET /exchange-rate retourne USD → CDF', async () => {
    const res = await request(app).get('/exchange-rate').expect(200);
    expect(res.body.from).toBe('USD');
    expect(res.body.to).toBe('CDF');
    expect(res.body.rate).toBe(2800);
    expect(res.body.source).toBeDefined();
    expect(res.body.fetchedAt).toBeDefined();
  });
});
