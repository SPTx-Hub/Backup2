const WINDOW_MS = 60_000;
const MAX = 60;
const buckets = new Map<string, { count: number; start: number }>();

export function rateLimit(key: string) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || now - b.start > WINDOW_MS) {
    buckets.set(key, { count: 1, start: now });
    return { ok: true };
  }
  b.count += 1;
  if (b.count > MAX) return { ok: false, retryAfter: Math.ceil((b.start + WINDOW_MS - now) / 1000) };
  return { ok: true };
}
