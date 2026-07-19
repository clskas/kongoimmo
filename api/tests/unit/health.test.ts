import request from 'supertest';
import { setupTestApp } from '../helpers/app';
import type { Server } from 'http';

describe('API smoke', () => {
  let app: Server;

  beforeAll(async () => {
    app = await setupTestApp();
  }, 60000);

  it('GET /health returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok', service: 'kongoimmo-api' });
  });
});
