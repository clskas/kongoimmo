import { createHmac } from 'crypto';
import { SmsService, normalizeHubPhone, sanitizeSmsText } from '../../src/sms/sms.service';
import { smtpTarget } from '../../src/mail/mail.service';

describe('SMS hub AfriSoft', () => {
  const env = { ...process.env };
  afterEach(() => {
    process.env = { ...env };
    jest.restoreAllMocks();
  });

  it('normalise les numéros RDC au format 243XXXXXXXXX', () => {
    expect(normalizeHubPhone('+243 970 000 001')).toBe('243970000001');
    expect(normalizeHubPhone('0970000001')).toBe('243970000001');
    expect(normalizeHubPhone('243970000001')).toBe('243970000001');
  });

  it('retire la ponctuation refusée par l’opérateur', () => {
    expect(sanitizeSmsText('Code : 123456. Valide!')).toBe('Code 123456 Valide');
  });

  it('sans identifiants, ne fait que journaliser (mock)', async () => {
    delete process.env.AFRISOFT_HUB_APP_ID;
    delete process.env.AFRISOFT_HUB_API_KEY;
    const fetchSpy = jest.spyOn(global, 'fetch');
    expect(await new SmsService().sendOtp('+243970000001', '123456')).toEqual({ sent: true, mock: true });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('envoie une requête signée HMAC au hub', async () => {
    process.env.AFRISOFT_HUB_APP_ID = 'kongoimmo';
    process.env.AFRISOFT_HUB_API_KEY = 'test-key';
    process.env.AFRISOFT_SMS_HUB_URL = 'https://hub.example';
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue(new Response('{}', { status: 200 }));

    expect(await new SmsService().sendOtp('+243970000001', '482913')).toEqual({ sent: true, mock: false });

    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://hub.example/v1/sms/send');
    const headers = init.headers as Record<string, string>;
    const body = JSON.parse(init.body as string);
    expect(body).toMatchObject({ app_id: 'kongoimmo', phone: '243970000001', text: 'Votre code KongoImmo 482913 Valide 10 minutes' });
    const expected = createHmac('sha256', 'test-key')
      .update(`${headers['X-AfriSoft-Timestamp']}.POST./v1/sms/send.${init.body}`)
      .digest('hex');
    expect(headers['X-AfriSoft-Signature']).toBe(expected);
    expect(headers['X-AfriSoft-App-Id']).toBe('kongoimmo');
  });

  it('signale un échec si le hub refuse', async () => {
    process.env.AFRISOFT_HUB_APP_ID = 'kongoimmo';
    process.env.AFRISOFT_HUB_API_KEY = 'test-key';
    jest.spyOn(global, 'fetch').mockResolvedValue(new Response('{"code":"HUB_APP_UNKNOWN"}', { status: 403 }));
    expect(await new SmsService().sendOtp('+243970000001', '482913')).toEqual({ sent: false, mock: false });
  });
});

describe('SMTP AfriSoft', () => {
  it('contacte le serveur mutualisé avec un nom TLS valide', () => {
    expect(smtpTarget('mail.afri-soft.com')).toEqual({ host: 'mail5013.site4now.net', servername: 'mail5013.site4now.net' });
    expect(smtpTarget('smtp-relay.brevo.com')).toEqual({ host: 'smtp-relay.brevo.com', servername: 'smtp-relay.brevo.com' });
  });
});
