/**
 * `?<key>=0–1|0–100%|end` → a frozen progress in 0..1 (screenshots, reviews),
 * or null when the parameter is absent or invalid.
 */
export function parseSeek(search: string, key: string): number | null {
  const raw = new URLSearchParams(search).get(key);
  if (raw === null || raw.trim() === '') return null;
  if (raw === 'end') return 1;
  const value = Number(raw.replace('%', ''));
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.min(1, value > 1 ? value / 100 : value);
}
