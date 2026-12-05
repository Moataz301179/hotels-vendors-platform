/**
 * Release endpoint rate limits.
 *
 * Per user and per tenant, so one compromised session cannot drain a queue of
 * funder instructions and a tenant cannot flood the funder with retries. The
 * backing store is injectable: production uses Redis (shared across instances),
 * tests use the in-memory backing.
 */

export type RateLimitBacking = {
  incr(key: string, windowMs: number, now: Date): Promise<number>;
};

export type RateLimitDecision = {
  allowed: boolean;
  reason?: "USER_LIMIT" | "TENANT_LIMIT";
  retryAfterSeconds: number;
};

export type RateLimitOptions = {
  perUserPerWindow?: number;
  perTenantPerWindow?: number;
  windowMs?: number;
  now?: () => Date;
  backing?: RateLimitBacking;
};

export function memoryBacking(): RateLimitBacking {
  const counters = new Map<string, { count: number; resetAt: number }>();
  return {
    async incr(key, windowMs, now) {
      const entry = counters.get(key);
      if (!entry || entry.resetAt <= now.getTime()) {
        counters.set(key, { count: 1, resetAt: now.getTime() + windowMs });
        return 1;
      }
      entry.count += 1;
      return entry.count;
    },
  };
}

export function createReleaseRateLimiter(options: RateLimitOptions = {}) {
  const perUser = options.perUserPerWindow ?? 10;
  const perTenant = options.perTenantPerWindow ?? 60;
  const windowMs = options.windowMs ?? 60_000;
  const now = options.now ?? (() => new Date());
  const backing = options.backing ?? memoryBacking();

  return {
    async check(input: { tenantId: string; userId: string }): Promise<RateLimitDecision> {
      const at = now();
      const windowStart = Math.floor(at.getTime() / windowMs);
      const userCount = await backing.incr(`rel:user:${input.userId}:${windowStart}`, windowMs, at);
      if (userCount > perUser) {
        return { allowed: false, reason: "USER_LIMIT", retryAfterSeconds: Math.ceil(windowMs / 1000) };
      }
      const tenantCount = await backing.incr(`rel:tenant:${input.tenantId}:${windowStart}`, windowMs, at);
      if (tenantCount > perTenant) {
        return { allowed: false, reason: "TENANT_LIMIT", retryAfterSeconds: Math.ceil(windowMs / 1000) };
      }
      return { allowed: true, retryAfterSeconds: 0 };
    },
  };
}
