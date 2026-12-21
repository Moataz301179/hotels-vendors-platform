import { prisma } from "@/lib/prisma";
import { BUFFER_BLOCK_THRESHOLD_BPS, BUFFER_DEFAULT_RATE_BPS } from "./dual-price-engine";

export type DualPriceBufferSettings = {
  conversionBufferBps: number;
  minFactorBufferBps: number;
};

/**
 * Reads the settings-backed dual-price buffers. A missing or invalid settings
 * row deliberately falls back to the reviewed code defaults; callers must not
 * invent a buffer when the platform has not been configured.
 */
export async function getDualPriceBufferSettings(): Promise<DualPriceBufferSettings> {
  let row: { conversionBufferBps: number; minFactorBufferBps: number } | null;
  try {
    row = await prisma.platformSettings.findFirst({
      orderBy: { createdAt: "asc" },
      select: { conversionBufferBps: true, minFactorBufferBps: true },
    });
  } catch {
    throw new Error("PRICING_SETTINGS_UNAVAILABLE");
  }
  if (
    row &&
    Number.isFinite(row.conversionBufferBps) && row.conversionBufferBps >= 0 &&
    Number.isFinite(row.minFactorBufferBps) && row.minFactorBufferBps >= 0 &&
    row.minFactorBufferBps <= row.conversionBufferBps
  ) {
    return { conversionBufferBps: Number(row.conversionBufferBps), minFactorBufferBps: Number(row.minFactorBufferBps) };
  }
  return { conversionBufferBps: BUFFER_DEFAULT_RATE_BPS, minFactorBufferBps: BUFFER_BLOCK_THRESHOLD_BPS };
}
