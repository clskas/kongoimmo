import { SerdipayService } from '../../src/serdipay/serdipay.service';

const input = { amountUsd: 10, phone: '+243900000001', purpose: 'subscription' as const, referenceId: 'p1', userId: 'u1' };

describe('SerdiPay — pas de faux paiement en production', () => {
  const saved = { ...process.env };
  afterEach(() => { process.env = { ...saved }; });

  function prod(extra: Record<string, string | undefined> = {}) {
    process.env = { ...saved, NODE_ENV: 'production', SERDIPAY_MOCK: undefined, SERDIPAY_BASE_URL: undefined,
      SERDIPAY_CLIENT_ID: undefined, SERDIPAY_CLIENT_SECRET: undefined, SERDIPAY_WEBHOOK_SECRET: undefined, ...extra };
  }

  it('sans configuration : paiement refusé (failed), jamais « completed »', async () => {
    prod();
    const svc = new SerdipayService();
    expect(svc.isMock()).toBe(false);
    const res = await svc.initiatePayment(input);
    expect(res.status).toBe('failed');
    expect(res.mock).toBe(false);
  });

  it('erreur du fournisseur : paiement failed', async () => {
    prod({ SERDIPAY_BASE_URL: 'http://127.0.0.1:9', SERDIPAY_CLIENT_ID: 'x', SERDIPAY_CLIENT_SECRET: 'y' });
    const res = await new SerdipayService().initiatePayment(input);
    expect(res.status).toBe('failed');
  });

  it('webhook refusé sans secret configuré', () => {
    prod();
    const svc = new SerdipayService();
    expect(svc.verifyWebhookSignature('serdipay-dev-secret', '{}')).toBe(false);
    expect(svc.verifyWebhookSignature('mock', '{}')).toBe(false);
  });

  it('SERDIPAY_MOCK=true explicite reste possible (tests de recette)', async () => {
    prod({ SERDIPAY_MOCK: 'true' });
    const res = await new SerdipayService().initiatePayment(input);
    expect(res.status).toBe('completed');
  });
});
