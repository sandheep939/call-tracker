/**
 * Removes formatting (spaces, dashes, brackets, dots) so the same number
 * written differently hashes the same. Keeps a single leading `+`.
 *
 * Limitation: numbers saved without a country code are not matched to the
 * same number with one; that needs the company's default region.
 */
export function normalizePhoneNumber(raw: string): string {
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, '');
  return trimmed.startsWith('+') ? `+${digits}` : digits;
}
