import { Injectable, Logger } from '@nestjs/common';
import nodemailer, { Transporter } from 'nodemailer';

/** Alias DNS → serveur mutualisé dont le certificat TLS est valide (même dispositif que Reserva). */
const SHARED_SMTP_SERVERS: Record<string, string> = {
  'mail.afri-soft.com': 'mail5013.site4now.net',
};

/** Hôte réellement contacté et nom TLS vérifié pour un SMTP_HOST donné. */
export function smtpTarget(host: string, explicitServername = ''): { host: string; servername: string } {
  const h = host.trim().toLowerCase().replace(/\.$/, '');
  const servername = explicitServername.trim() || SHARED_SMTP_SERVERS[h] || h;
  return { host: servername.endsWith('.site4now.net') ? servername : h, servername };
}

/**
 * Envoi d'e-mails transactionnels via SMTP : en production, le compte noreply@afri-soft.com
 * (mail.afri-soft.com:587, STARTTLS), comme Reserva. Tout autre fournisseur SMTP convient.
 * Sans SMTP_HOST ou sans SMTP_PASS, les e-mails sont seulement journalisés (mode mock, dev et tests).
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter | null = null;

  /** Sans hôte, ou avec un compte sans mot de passe : rien n'est réellement envoyé. */
  isMock(): boolean {
    return !process.env.SMTP_HOST || (!!process.env.SMTP_USER && !process.env.SMTP_PASS);
  }

  private getTransporter(): Transporter {
    if (!this.transporter) {
      const port = parseInt(process.env.SMTP_PORT || '587', 10);
      const { host, servername } = smtpTarget(process.env.SMTP_HOST || '', process.env.SMTP_TLS_SERVERNAME);
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        requireTLS: port !== 465,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
        tls: { servername },
        connectionTimeout: 30_000,
        greetingTimeout: 30_000,
        socketTimeout: 30_000,
      });
    }
    return this.transporter;
  }

  /** Code de connexion / liaison. Retourne mock=true si non réellement envoyé. */
  async sendOtp(email: string, code: string, purpose: 'login' | 'link'): Promise<{ sent: boolean; mock: boolean }> {
    if (this.isMock()) {
      this.logger.log(`[EMAIL OTP MOCK] ${email} → ${code}`);
      return { sent: true, mock: true };
    }
    const action = purpose === 'link' ? 'lier cette adresse à votre compte' : 'vous connecter';
    try {
      await this.getTransporter().sendMail({
        from: process.env.MAIL_FROM || `KongoImmo <${process.env.SMTP_USER || 'noreply@afri-soft.com'}>`,
        // Enveloppe = compte authentifié : le relais refuse un autre MAIL FROM.
        ...(process.env.SMTP_USER ? { envelope: { from: process.env.SMTP_USER, to: email } } : {}),
        to: email,
        subject: `${code} est votre code KongoImmo`,
        text:
          `Votre code pour ${action} sur KongoImmo : ${code}\n\n` +
          `Il expire dans 10 minutes. Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.`,
        html: otpHtml(code, action),
      });
      return { sent: true, mock: false };
    } catch (e) {
      this.logger.error(`SMTP error: ${(e as Error).message}`);
      return { sent: false, mock: false };
    }
  }
}

function otpHtml(code: string, action: string): string {
  return `<!doctype html><html lang="fr"><body style="margin:0;background:#f4f6f8;font-family:Segoe UI,Roboto,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:480px;background:#ffffff;border-radius:16px;padding:32px">
<tr><td style="font-size:20px;font-weight:700;color:#0b3d2e">KongoImmo</td></tr>
<tr><td style="padding-top:16px;font-size:15px;color:#333">Votre code pour ${action} :</td></tr>
<tr><td style="padding:24px 0;font-size:34px;font-weight:700;letter-spacing:8px;color:#0b3d2e">${code}</td></tr>
<tr><td style="font-size:13px;color:#666">Ce code expire dans 10 minutes. Ne le communiquez à personne : KongoImmo ne vous le demandera jamais.<br><br>
Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.</td></tr>
</table></td></tr></table></body></html>`;
}
