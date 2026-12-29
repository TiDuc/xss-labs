import "server-only";

// Token bucket trong bộ nhớ: đủ cho một instance hub (docker compose). Nhiều instance thì cần Redis.
type Bucket = { tokens: number; at: number };
const buckets = new Map<string, Bucket>();

export function allow(key: string, capacity: number, refillPerSec: number): boolean {
  const now = Date.now();
  const b = buckets.get(key) ?? { tokens: capacity, at: now };
  b.tokens = Math.min(capacity, b.tokens + ((now - b.at) / 1000) * refillPerSec);
  b.at = now;
  const ok = b.tokens >= 1;
  if (ok) b.tokens -= 1;
  buckets.set(key, b);
  if (buckets.size > 50_000) {
    for (const [k, v] of buckets) if (now - v.at > 60_000) buckets.delete(k);
  }
  return ok;
}
