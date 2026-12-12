import { Injectable, Logger } from '@nestjs/common';
import { createHash, createHmac, randomUUID } from 'crypto';

const HUB_PATH = '/v1/sms/send';

/** Numéro RDC au format attendu par le hub : 243XXXXXXXXX, sans « + ». */
export function normalizeHubPhone(phone: string): string {
  let p = String(phone || '').replace(/[\s.-]/g, '');
  if (p.startsWith('+')) p = p.slice(1);
  if (/^0\d{9}$/.test(p)) p = `243${p.slice(1)}`;
  return p;
}

/** L'opérateur rejette la ponctuation de phrase (. : ; ! ?) et les @ / #. */
export function sanitizeSmsText(text: string): string {
  return String(text || '')
    .replace(/[.:;!?@#]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Envoi des SMS par le hub AfriSoft (sms.afri-soft.com), comme SafeAlert, Reserva et CongoWash.
 * Le hub relaie vers SerdiPay : aucune clé SerdiPay SMS n'est nécessaire ici.
 * Sans AFRISOFT_HUB_APP_ID / AFRISOFT_HUB_API_KEY, les SMS sont seulement journalisés (dev et tests).
 */
@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);

  private appId(): string {
    return (process.env.AFRISOFT_HUB_APP_ID || process.env.AFRISOFT_SMS_HUB_APP_ID || '').trim();
  }

  private apiKey(): string {
    return (process.env.AFRISOFT_HUB_API_KEY || process.env.AFRISOFT_SMS_HUB_API_KEY || '').trim();
  }

  private baseUrl(): string {
    return (process.env.AFRISOFT_SMS_HUB_URL || 'https://sms.afri-soft.com').trim().replace(/\/$/, '');
  }

  isMock(): boolean {
    return !this.appId() || !this.apiKey();
  }

  /** Code de connexion / liaison. Retourne mock=true si non réellement envoyé. */
  async sendOtp(phone: string, code: string): Promise<{ sent: boolean; mock: boolean }> {
    if (this.isMock()) {
      this.logger.log(`[SMS OTP MOCK] ${phone} → ${code}`);
      return { sent: true, mock: true };
    }
    const sent = await this.send(phone, `Votre code KongoImmo ${code} Valide 10 minutes`, 'otp');
    return { sent, mock: false };
  }

  async send(phone: string, message: string, purpose = 'notify'): Promise<boolean> {
    const appId = this.appId();
    const apiKey = this.apiKey();
    const to = normalizeHubPhone(phone);
    const text = sanitizeSmsText(message).slice(0, 640);
    const rawBody = JSON.stringify({
      app_id: appId,
      phone: to,
      text,
      reference: `${appId}_${purpose}_${randomUUID()}`,
      idempotency_key: `${appId}:${purpose}:${to}:${createHash('sha256').update(text).digest('hex').slice(0, 16)}`,
    });
    const ts = String(Math.floor(Date.now() / 1000));
    const signature = createHmac('sha256', apiKey).update(`${ts}.POST.${HUB_PATH}.${rawBody}`).digest('hex');

    try {
      const res = await fetch(`${this.baseUrl()}${HUB_PATH}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-AfriSoft-App-Id': appId,
          'X-AfriSoft-Api-Key': apiKey,
          'X-AfriSoft-Timestamp': ts,
          'X-AfriSoft-Signature': signature,
        },
        body: rawBody,
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { code?: string; message?: string };
        this.logger.error(`SMS hub error ${res.status} ${data.code || data.message || ''}`.trim());
        return false;
      }
      return true;
    } catch (e) {
      this.logger.error(`SMS hub error: ${(e as Error).message}`);
      return false;
    }
  }
}
