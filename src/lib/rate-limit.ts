import { prisma } from "@/lib/db";

const MAX_KEY_LENGTH = 200;
const CLEANUP_PROBABILITY = 0.01;
const CLEANUP_AGE_MS = 24 * 60 * 60 * 1000;

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
};

function safeKey(key: string): string {
  return key.length > MAX_KEY_LENGTH ? key.slice(0, MAX_KEY_LENGTH) : key;
}

// Satu statement atomik: aman terhadap request paralel.
export async function consumeRateLimit(
  rawKey: string,
  { limit, windowSec }: { limit: number; windowSec: number },
): Promise<RateLimitResult> {
  const key = safeKey(rawKey);
  const rows = await prisma.$queryRaw<{ count: number; window_start: Date }[]>`
    INSERT INTO rate_limits (key, count, window_start)
    VALUES (${key}, 1, now())
    ON CONFLICT (key) DO UPDATE SET
      count = CASE
        WHEN rate_limits.window_start <= now() - make_interval(secs => ${windowSec}::double precision)
        THEN 1 ELSE rate_limits.count + 1 END,
      window_start = CASE
        WHEN rate_limits.window_start <= now() - make_interval(secs => ${windowSec}::double precision)
        THEN now() ELSE rate_limits.window_start END
    RETURNING count, window_start`;

  if (Math.random() < CLEANUP_PROBABILITY) {
    void prisma.rateLimit
      .deleteMany({ where: { windowStart: { lt: new Date(Date.now() - CLEANUP_AGE_MS) } } })
      .catch(() => {});
  }

  const row = rows[0];
  const count = Number(row.count);
  const elapsedSec = (Date.now() - row.window_start.getTime()) / 1000;
  return {
    allowed: count <= limit,
    remaining: Math.max(0, limit - count),
    retryAfterSec: Math.max(1, Math.ceil(windowSec - elapsedSec)),
  };
}

export async function resetRateLimit(rawKey: string): Promise<void> {
  await prisma.rateLimit.deleteMany({ where: { key: safeKey(rawKey) } });
}
