/**
 * Normalizes an Israeli phone number to international format: +972XXXXXXXXX
 * Also handles numbers already in international format.
 * Returns the normalized number or the original if it can't be normalized.
 */
export function normalizePhone(raw) {
  if (!raw) return raw;
  const cleaned = String(raw).replace(/[\s\-().]/g, '');
  if (!cleaned) return raw;

  // Already in international format with + (e.g. +972501234567)
  if (cleaned.startsWith('+')) return cleaned;

  // Starts with 972 (e.g. 972501234567)
  if (cleaned.startsWith('972') && cleaned.length >= 12) return '+' + cleaned;

  // Local Israeli format starting with 0 (e.g. 0501234567)
  if (cleaned.startsWith('0') && cleaned.length >= 9) return '+972' + cleaned.slice(1);

  // Fallback: return as-is (could be partial or foreign)
  return cleaned;
}
/**
 * Accepts the ways people actually type Israeli mobiles — 050-123-4567,
 * 0501234567, 972501234567, +972 50 123 4567 — and returns +972XXXXXXXXX.
 */
export function validateIsraeliPhone(raw) {
  const cleaned = String(raw || '').trim().replace(/[\s\-().]/g, '');
  if (!cleaned) return { normalized: null, error: null };
  let digits = cleaned.replace(/^\+/, '');
  if (digits.startsWith('0')) digits = '972' + digits.slice(1);
  const normalized = '+' + digits;
  if (!/^\+972\d{8,9}$/.test(normalized)) {
    return { normalized: null, error: 'מספר לא תקין (למשל 050-1234567)' };
  }
  return { normalized, error: null };
}
