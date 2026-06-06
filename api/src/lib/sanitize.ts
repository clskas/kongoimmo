/** Nettoyage basique des entrées utilisateur (XSS / injection texte). */
export function sanitizeString(value: unknown, maxLen = 500): string | undefined {
  if (value == null) return undefined;
  const str = String(value)
    .replace(/[\0\x08\x0B\x0C\x0E-\x1F]/g, '')
    .trim()
    .slice(0, maxLen);
  return str.length ? str : undefined;
}

export function sanitizePhone(value: unknown): string | undefined {
  const raw = sanitizeString(value, 20);
  if (!raw) return undefined;
  const cleaned = raw.replace(/[^\d+]/g, '');
  return cleaned.length >= 9 ? cleaned : undefined;
}

export function sanitizeOtpCode(value: unknown): string | undefined {
  const raw = sanitizeString(value, 6);
  if (!raw || !/^\d{6}$/.test(raw)) return undefined;
  return raw;
}
