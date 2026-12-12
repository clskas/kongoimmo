import request from 'supertest';
import type { Server } from 'http';
import { setupTestApp } from '../helpers/app';
import { authHeader, tokenForSeedUser } from '../helpers/auth';
import { SEED } from '../helpers/constants';

let app: Server;

beforeAll(async () => {
  app = await setupTestApp();
}, 60000);

describe('Régression — Blocage d’utilisateurs', () => {
  const agencyToken = tokenForSeedUser('agency');
  const seekerToken = tokenForSeedUser('seeker');
  let convId: string;

  afterAll(async () => {
    // Remet l'état propre pour les autres suites.
    await request(app).delete(`/blocks/${SEED.agencyId}`).set(authHeader(seekerToken));
  });

  it('une conversation ouverte expose l’interlocuteur et l’état du blocage', async () => {
    const conv = await request(app)
      .post('/conversations')
      .set(authHeader(agencyToken))
      .send({ recipientId: SEED.seekerId })
      .expect(201);
    convId = conv.body.id;

    const res = await request(app).get(`/conversations/${convId}`).set(authHeader(seekerToken)).expect(200);
    expect(res.body).toMatchObject({ id: convId, other_user_id: SEED.agencyId, blocked_by_me: false, blocked_me: false });
  });

  it('POST /blocks bloque, et le bloqué ne peut plus écrire', async () => {
    await request(app).post('/blocks').set(authHeader(seekerToken)).send({ userId: SEED.agencyId }).expect(200);
    // Idempotent
    await request(app).post('/blocks').set(authHeader(seekerToken)).send({ userId: SEED.agencyId }).expect(200);

    await request(app)
      .post(`/conversations/${convId}/messages`)
      .set(authHeader(agencyToken))
      .send({ body: 'Bonjour ?' })
      .expect(403);
    // Celui qui bloque ne peut pas non plus écrire tant qu'il n'a pas débloqué.
    await request(app)
      .post(`/conversations/${convId}/messages`)
      .set(authHeader(seekerToken))
      .send({ body: 'Test' })
      .expect(403);
    // Aucune nouvelle conversation possible entre eux.
    await request(app)
      .post('/conversations')
      .set(authHeader(agencyToken))
      .send({ recipientId: SEED.seekerId })
      .expect(403);
  });

  it('les deux côtés voient l’état du blocage', async () => {
    const mine = await request(app).get(`/conversations/${convId}`).set(authHeader(seekerToken)).expect(200);
    expect(mine.body).toMatchObject({ blocked_by_me: true, blocked_me: false });
    const theirs = await request(app).get(`/conversations/${convId}`).set(authHeader(agencyToken)).expect(200);
    expect(theirs.body).toMatchObject({ blocked_by_me: false, blocked_me: true });

    const list = await request(app).get('/blocks').set(authHeader(seekerToken)).expect(200);
    expect(list.body.map((b: { id: string }) => b.id)).toContain(SEED.agencyId);
    const convs = await request(app).get('/conversations').set(authHeader(seekerToken)).expect(200);
    expect(convs.body.find((c: { id: string }) => c.id === convId)).toMatchObject({ blocked_by_me: true });
  });

  it('DELETE /blocks/:userId débloque et rétablit l’envoi', async () => {
    await request(app).delete(`/blocks/${SEED.agencyId}`).set(authHeader(seekerToken)).expect(200);
    await request(app)
      .post(`/conversations/${convId}/messages`)
      .set(authHeader(agencyToken))
      .send({ body: 'Bonjour à nouveau' })
      .expect(201);
  });

  it('refuse les demandes invalides', async () => {
    await request(app).post('/blocks').set(authHeader(seekerToken)).send({ userId: SEED.seekerId }).expect(400);
    await request(app).post('/blocks').set(authHeader(seekerToken)).send({ userId: 'nope' }).expect(400);
    await request(app)
      .post('/blocks')
      .set(authHeader(seekerToken))
      .send({ userId: '00000000-0000-4000-8000-000000000000' })
      .expect(404);
    await request(app).post('/blocks').send({ userId: SEED.agencyId }).expect(401);
  });

  it('un non-participant ne voit pas la conversation', async () => {
    await request(app).get(`/conversations/${convId}`).set(authHeader(tokenForSeedUser('owner'))).expect(404);
  });
});
