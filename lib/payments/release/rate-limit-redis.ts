/**
 * Redis-backed rate limit backing for the release endpoints: a platform limit,
 * not an instance limit. Falls back to the in-process counter when Redis is
 * unreachable, through the same interface.
 */

import { getRedis } from "@/lib/redis";
import { memoryBacking, type RateLimitBacking } from "./rate-limit";

export function redisBacking(): RateLimitBacking {
  const fallback = memoryBacking();
  return {
    async incr(key: string, windowMs: number, now: Date): Promise<number> {
      const client = getRedis();
      if (client) {
        try {
          const count = await client.incr(key);
          if (count === 1) await client.pexpire(key, windowMs);
          return count;
        } catch {
          // fall through to the in-process counter
        }
      }
      return fallback.incr(key, windowMs, now);
    },
  };
}
