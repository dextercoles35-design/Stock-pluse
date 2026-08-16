import Redis from "ioredis";

let redis: Redis | null = null;
if (process.env.REDIS_URL) {
  redis = new Redis(process.env.REDIS_URL);
}

// Dev/preview fallback so the app runs without a Redis instance provisioned.
const memoryStore = new Map<string, { value: string; expiresAt: number }>();

/**
 * Get-or-set cache wrapper. Used to gate the AI summary endpoint so a given
 * ticker only triggers one OpenAI/Anthropic call per TTL window, regardless
 * of how many users request it.
 */
export async function cached<T>(
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>
): Promise<{ data: T; cached: boolean }> {
  if (redis) {
    const existing = await redis.get(key);
    if (existing) {
      return { data: JSON.parse(existing) as T, cached: true };
    }
    const fresh = await fetcher();
    await redis.set(key, JSON.stringify(fresh), "EX", ttlSeconds);
    return { data: fresh, cached: false };
  }

  const hit = memoryStore.get(key);
  if (hit && hit.expiresAt > Date.now()) {
    return { data: JSON.parse(hit.value) as T, cached: true };
  }
  const fresh = await fetcher();
  memoryStore.set(key, {
    value: JSON.stringify(fresh),
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
  return { data: fresh, cached: false };
}
