import request from 'supertest';
import type { Server } from 'http';
import { setupTestApp } from '../helpers/app';
import { authHeader, tokenForSeedUser } from '../helpers/auth';
import { SEED } from '../helpers/constants';

let app: Server;

beforeAll(async () => {
  app = await setupTestApp();
}, 60000);

describe('Régression — Conversations', () => {
  const ownerToken = tokenForSeedUser('owner');
  const seekerToken = tokenForSeedUser('seeker');

  let convId: string;

  it('POST /conversations crée une conversation', async () => {
    const res = await request(app)
      .post('/conversations')
      .set(authHeader(ownerToken))
      .send({ recipientId: SEED.seekerId })
      .expect(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body).toHaveProperty('created_at');
    convId = res.body.id;
  });

  it('GET /conversations liste les conversations', async () => {
    const res = await request(app)
      .get('/conversations')
      .set(authHeader(ownerToken))
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it('POST /conversations/:id/messages envoie un message', async () => {
    const res = await request(app)
      .post(`/conversations/${convId}/messages`)
      .set(authHeader(ownerToken))
      .send({ body: 'Bonjour, je suis intéressé par votre bien.' })
      .expect(201);
    expect(res.body.body).toBe('Bonjour, je suis intéressé par votre bien.');
    expect(res.body.sender_id).toBe(SEED.ownerId);
  });

  it('GET /conversations/:id/messages liste les messages', async () => {
    const res = await request(app)
      .get(`/conversations/${convId}/messages`)
      .set(authHeader(ownerToken))
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it('POST /conversations sans auth retourne 401', async () => {
    await request(app)
      .post('/conversations')
      .send({ recipientId: SEED.seekerId })
      .expect(401);
  });
});
