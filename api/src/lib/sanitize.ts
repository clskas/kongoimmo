/** Nettoie un numéro (chiffres + + optionnel). */
export function sanitizePhone(input: string | undefined | null): string | undefined {
  if (!input) return undefined;
  const cleaned = String(input).replace(/[^\d+]/g, '').slice(0, 20);
  return cleaned.length >= 9 ? cleaned : undefined;
}

/** Accepte uniquement un OTP à 6 chiffres. */
export function sanitizeOtpCode(input: string | undefined | null): string | undefined {
  if (!input) return undefined;
  const code = String(input).replace(/\D/g, '').slice(0, 6);
  return /^\d{6}$/.test(code) ? code : undefined;
}
