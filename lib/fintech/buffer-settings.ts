/**
 * Settings-backed dual-price buffer constants.
 *
 * The values live on PlatformSettings. The code constants remain as fallback
 * defaults so existing callers and tests keep working without a settings row,
 * but every caller must read via this helper, not import the bare constants.
 *
 * Where they were hardcoded (now reading from settings):
 *   - lib/fintech/dual-price-engine.ts line 27 (12% default) and line 28 (8% minimum)
 *   - lib/fintech/factoring-gate.ts line 28 (import of the 12% constant)
 *   - app/api/v2/quotes/route.ts line 11 (import of the 12% constant)
 *   - lib/agents/debate-engine.ts line 11 (both constants)
 *   - tests/p0/dual-price-engine.spec.ts line 3 (both constants)
 */
import { prisma } from "@/lib/prisma";
import { BUFFER_DEFAULT_RATE_BPS, BUFFER_BLOCK_THRESHOLD_BPS } from "./dual-price-engine";

export interface DualPriceBufferSettings {
  conversionBufferBps: number;
  minFactorBufferBps: number;
}

export async function getDualPriceBufferSettings(
  tx?: { platformSettings: { findFirst: Function } }
): Promise<DualPriceBufferSettings> {
  // The caller may already be inside a transaction (quote creation is, and the
  // funding route may be), so we accept either the tx client or the global.
  const client = (tx ?? prisma) as unknown as {
    platformSettings: {
      findFirst: (args: { orderBy?: unknown; select?: unknown }) => Promise<{ conversionBufferBps: number; minFactorBufferBps: number } | null>;
    };
  };
  const row = await client.platformSettings.findFirst({
    orderBy: { updatedAt: "desc" },
    select: { conversionBufferBps: true, minFactorBufferBps: true },
  });
  // Both must be present and non-negative and the minimum must not exceed the
  // conversion rate. Otherwise fall back to the code constants so a missing or
  // corrupt settings row does not silently disable factoring.
  if (
    row &&
    Number.isFinite(row.conversionBufferBps) && row.conversionBufferBps >= 0 &&
    Number.isFinite(row.minFactorBufferBps) && row.minFactorBufferBps >= 0 &&
    row.minFactorBufferBps <= row.conversionBufferBps
  ) {
    return {
      conversionBufferBps: Number(row.conversionBufferBps),
      minFactorBufferBps: Number(row.minFactorBufferBps),
    };
  }
  return {
    conversionBufferBps: BUFFER_DEFAULT_RATE_BPS,
    minFactorBufferBps: BUFFER_BLOCK_THRESHOLD_BPS,
  };
}
