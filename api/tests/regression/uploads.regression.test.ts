import request from 'supertest';
import path from 'path';
import fs from 'fs';
import type { Server } from 'http';
import { setupTestApp } from '../helpers/app';
import { authHeader, tokenForSeedUser } from '../helpers/auth';
import { SEED } from '../helpers/constants';

let app: Server;

beforeAll(async () => {
  app = await setupTestApp();
}, 60000);

describe('Régression — Uploads', () => {
  const ownerToken = tokenForSeedUser('owner');
  const testImagePath = path.join(__dirname, '../fixtures/test-image.jpg');

  beforeAll(() => {
    if (!fs.existsSync(testImagePath)) {
      const pixel = Buffer.from([
        0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46,
        0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00,
        0xFF, 0xDB, 0x00, 0x43, 0x00, 0x08, 0x06, 0x06, 0x07, 0x06,
        0x05, 0x08, 0x07, 0x07, 0x07, 0x09, 0x09, 0x08, 0x0A, 0x0C,
        0x14, 0x0D, 0x0C, 0x0B, 0x0B, 0x0C, 0x19, 0x12, 0x13, 0x0F,
        0x14, 0x1D, 0x1A, 0x1F, 0x1E, 0x1D, 0x1A, 0x1C, 0x1C, 0x20,
        0x24, 0x2E, 0x27, 0x20, 0x22, 0x2C, 0x23, 0x1C, 0x1C, 0x28,
        0x37, 0x29, 0x2C, 0x30, 0x31, 0x34, 0x34, 0x34, 0x1F, 0x27,
        0x39, 0x3D, 0x38, 0x32, 0x3C, 0x2E, 0x33, 0x34, 0x32,
      ]);
      fs.writeFileSync(testImagePath, pixel);
    }
  });

  afterAll(() => {
    if (fs.existsSync(testImagePath)) {
      fs.unlinkSync(testImagePath);
    }
  });

  it('POST /uploads/property-image upload un fichier', async () => {
    const res = await request(app)
      .post('/uploads/property-image')
      .set(authHeader(ownerToken))
      .attach('image', testImagePath)
      .field('propertyId', SEED.propertyVillaId)
      .expect(201);
    expect(res.body).toHaveProperty('url');
    expect(res.body).toHaveProperty('image');
    expect(res.body.image.property_id).toBe(SEED.propertyVillaId);
  });

  it('POST /uploads/property-image sans auth retourne 401', async () => {
    await request(app)
      .post('/uploads/property-image')
      .expect(401);
  });

  it('POST /uploads/property-image sans fichier retourne 400', async () => {
    await request(app)
      .post('/uploads/property-image')
      .set(authHeader(ownerToken))
      .field('propertyId', SEED.propertyVillaId)
      .expect(400);
  });
});
