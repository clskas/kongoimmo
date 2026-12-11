import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';

export type SerdipayPaymentPurpose = 'escrow' | 'subscription';

export type SerdipayInitiateInput = {
  amountUsd: number;
  phone: string;
  purpose: SerdipayPaymentPurpose;
  referenceId: string;
  userId: string;
  metadata?: Record<string, string>;
};

export type SerdipayInitiateResult = {
  paymentId: string;
  status: 'pending' | 'completed' | 'failed';
  mock: boolean;
  provider: 'serdipay' | 'mock';
};

function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

@Injectable()
export class SerdipayService {
  private readonly logger = new Logger(SerdipayService.name);
  private readonly pending = new Map<string, SerdipayInitiateInput & { createdAt: number }>();

  isMock(): boolean {
    if (process.env.SERDIPAY_MOCK === 'true') return true;
    if (process.env.SERDIPAY_MOCK === 'false') return false;
    // Production : jamais de simulation implicite (un paiement simulé est « réussi » sans payer).
    if (isProduction()) return false;
    return !process.env.SERDIPAY_CLIENT_ID || !process.env.SERDIPAY_CLIENT_SECRET;
  }

  getWebhookSecret(): string {
    const secret = process.env.SERDIPAY_WEBHOOK_SECRET || process.env.SERDIPAY_CLIENT_SECRET;
    if (secret) return secret;
    // Production sans secret : aucun webhook accepté (sinon signature devinable).
    return isProduction() ? '' : 'serdipay-dev-secret';
  }

  async sendOtp(phone: string, code: string): Promise<{ sent: boolean; mock: boolean }> {
    if (this.isMock() || !process.env.SERDIPAY_SMS_PATH) {
      this.logger.log(`[OTP MOCK] ${phone} → ${code}`);
      return { sent: true, mock: true };
    }

    const base = process.env.SERDIPAY_BASE_URL;
    const path = process.env.SERDIPAY_SMS_PATH || '/sms/send';
    try {
      const res = await fetch(`${base}${path}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${await this.getAccessToken()}`,
        },
        body: JSON.stringify({ phone, message: `KongoImmo code: ${code}` }),
      });
      if (!res.ok) {
        this.logger.warn(`SerdiPay SMS failed (${res.status}), falling back to mock log`);
        this.logger.log(`[OTP FALLBACK] ${phone} → ${code}`);
        return { sent: true, mock: true };
      }
      return { sent: true, mock: false };
    } catch (e) {
      this.logger.warn(`SerdiPay SMS error: ${(e as Error).message}`);
      this.logger.log(`[OTP FALLBACK] ${phone} → ${code}`);
      return { sent: true, mock: true };
    }
  }

  async initiatePayment(input: SerdipayInitiateInput): Promise<SerdipayInitiateResult> {
    const paymentId = `sp_${randomUUID().replace(/-/g, '').slice(0, 24)}`;

    if (this.isMock()) {
      this.pending.set(paymentId, { ...input, createdAt: Date.now() });
      this.logger.log(
        `[SERDIPAY MOCK] payment ${paymentId} ${input.purpose} ref=${input.referenceId} $${input.amountUsd}`,
      );
      return { paymentId, status: 'completed', mock: true, provider: 'mock' };
    }

    const base = process.env.SERDIPAY_BASE_URL;
    if (!base) {
      if (isProduction()) {
        this.logger.error('SERDIPAY_BASE_URL absent : paiement Mobile Money refusé');
        return { paymentId, status: 'failed', mock: false, provider: 'serdipay' };
      }
      this.pending.set(paymentId, { ...input, createdAt: Date.now() });
      return { paymentId, status: 'completed', mock: true, provider: 'mock' };
    }

    try {
      const res = await fetch(`${base}/payments/c2b`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${await this.getAccessToken()}`,
        },
        body: JSON.stringify({
          amount: input.amountUsd,
          currency: 'USD',
          phone: input.phone,
          external_reference: input.referenceId,
          metadata: {
            purpose: input.purpose,
            userId: input.userId,
            ...(input.metadata || {}),
          },
        }),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as { id?: string; status?: string };
      const id = data.id || paymentId;
      this.pending.set(id, { ...input, createdAt: Date.now() });
      return {
        paymentId: id,
        status: data.status === 'completed' ? 'completed' : 'pending',
        mock: false,
        provider: 'serdipay',
      };
    } catch (e) {
      this.logger.warn(`SerdiPay C2B failed: ${(e as Error).message}`);
      // Production : une erreur du fournisseur n'est JAMAIS un paiement réussi.
      if (isProduction()) return { paymentId, status: 'failed', mock: false, provider: 'serdipay' };
      this.pending.set(paymentId, { ...input, createdAt: Date.now() });
      return { paymentId, status: 'completed', mock: true, provider: 'mock' };
    }
  }

  consumePending(paymentId: string): (SerdipayInitiateInput & { createdAt: number }) | undefined {
    const item = this.pending.get(paymentId);
    if (item) this.pending.delete(paymentId);
    return item;
  }

  peekPending(paymentId: string): (SerdipayInitiateInput & { createdAt: number }) | undefined {
    return this.pending.get(paymentId);
  }

  verifyWebhookSignature(signature: string | undefined, rawBody: string): boolean {
    if (this.isMock() && (!signature || signature === 'mock')) return true;
    if (!signature) return false;
    if (!this.getWebhookSecret()) return false;
    // Simple shared-secret header check (HMAC can replace when SerdiPay docs specify algo)
    return signature === this.getWebhookSecret() || signature === `Bearer ${this.getWebhookSecret()}`;
  }

  private accessToken: string | null = null;
  private accessTokenExpires = 0;

  private async getAccessToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.accessTokenExpires) return this.accessToken;
    const base = process.env.SERDIPAY_BASE_URL;
    const clientId = process.env.SERDIPAY_CLIENT_ID;
    const clientSecret = process.env.SERDIPAY_CLIENT_SECRET;
    if (!base || !clientId || !clientSecret) {
      throw new Error('SerdiPay credentials missing');
    }
    const res = await fetch(`${base}/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'client_credentials',
        client_id: clientId,
        client_secret: clientSecret,
      }),
    });
    if (!res.ok) throw new Error(`OAuth ${res.status}`);
    const data = (await res.json()) as { access_token: string; expires_in?: number };
    this.accessToken = data.access_token;
    this.accessTokenExpires = Date.now() + ((data.expires_in || 3600) - 60) * 1000;
    return this.accessToken;
  }
}
