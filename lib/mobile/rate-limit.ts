import { rateLimitResponse, type RateLimitTier } from "@/lib/security/rate-limiter";
import { logRateLimit } from "@/lib/security/security-logger";

/**
 * Rate-limit guard for every `/api/v2/mobile/*` handler.
 *
 * Runs before authentication or database work so an unauthenticated flood
 * cannot reach the Clerk lookup or Prisma. The limiter keys on the forwarded
 * client IP and shares the platform tier buckets (`api` for reads, `financial`
 * for the strict delivery-code confirmation).
 */
export async function mobileRateLimit(
  request: Request,
  tier: RateLimitTier = "api",
): Promise<Response | null> {
  const limited = await rateLimitResponse(request, tier);
  if (limited) {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    logRateLimit(ip, request.url, tier);
  }
  return limited;
}
