/*
 * In-memory sliding-window rate limiter for auth endpoints.
 * Best-effort on serverless (each warm instance has its own window); use a
 * platform WAF or Upstash Redis for strict guarantees. Safe defaults here
 * still blunt credential stuffing and reset-token spam.
 */
const buckets = new Map();
const MAX_KEYS = 10000;

export function clientIp(req) {
  return req?.headers?.get?.('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
}

export function checkRateLimit(key, { limit = 5, windowMs = 10 * 60 * 1000 } = {}) {
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket || now - bucket.start > windowMs) {
    bucket = { count: 0, start: now };
    buckets.set(key, bucket);
  }
  bucket.count += 1;
  if (buckets.size > MAX_KEYS) {
    for (const [k, b] of buckets) {
      if (now - b.start > windowMs) buckets.delete(k);
      if (buckets.size <= MAX_KEYS / 2) break;
    }
  }
  return {
    allowed: bucket.count <= limit,
    retryAfterSec: Math.max(1, Math.ceil((bucket.start + windowMs - now) / 1000)),
  };
}

export function resetRateLimit(key) {
  buckets.delete(key);
}
