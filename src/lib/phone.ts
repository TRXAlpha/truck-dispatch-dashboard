/**
 * Phone numbers for driver login.
 * The Android app matches on digits only, so "0729 718 100" and
 * "0729718100" are the same driver. Store one clean form.
 */
export function normalizePhone(raw: string): string {
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, '');
  return trimmed.startsWith('+') ? `+${digits}` : digits;
}

export function phoneDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}

/** Same rule as the Android app: equal digits, or the same last 9 digits (+40 vs 0). */
export function phonesMatch(a: string, b: string): boolean {
  const x = phoneDigits(a);
  const y = phoneDigits(b);
  if (!x || !y) return false;
  if (x === y) return true;
  return x.length >= 9 && y.length >= 9 && x.slice(-9) === y.slice(-9);
}
