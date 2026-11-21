/**
 * Procurement + Budgetary — Dimension Store Module (M5).
 */
import { prisma } from "@/lib/prisma";

export function createStore(tenantId: string, name: string): Promise<{ id: string; name: string; status: string }> {
  return prisma.dimensionStore
    .create({ data: { tenantId, name } })
    .then((s) => ({ id: s.id, name: s.name, status: s.status }));
}

export function updateConfig(storeId: string, opts: { topics: string[]; primaryLookbackHours?: number; primaryLookbackDays?: number; fallbackWindowLabel?: string; fallbackDays?: number; retentionDays?: number; heatWindowDays?: number }): Promise<{ topics: string[] }> {
  return prisma.dimensionStoreConfig
    .upsert({
      where: { storeId },
      update: opts,
      create: { storeId, topics: opts.topics, ...opts },
    })
    .then((c) => ({ topics: c.topics as string[] }));
}

export function addTopicConfig(storeId: string, tenantId: string, topic: string, categories: string[]): Promise<{ id: string; topic: string; categories: string[] }> {
  return prisma.dimensionStoreTopicConfig
    .upsert({
      where: { storeId_topic: { storeId, topic } as never },
      update: { categories },
      create: { storeId, tenantId, topic, categories },
    })
    .then((c) => ({ id: c.id, topic: c.topic, categories: c.categories as string[] }));
}

/** M5.3: compute price-winner heat (Deterministic, 0–100, valid for heatWindowDays). */
export async function computePriceWinnerHeat(storeId: string, topic: string, category: string, key: string): Promise<{ heatScore: number | null; status: "ACTIVE" | "STALE" }> {
  const config = await prisma.dimensionStoreConfig.findFirst({
    where: { storeId, deletedAt: null },
    select: { heatWindowDays: true, primaryLookbackHours: true, primaryLookbackDays: true },
  });
  const windowEnd = new Date();
  const windowStart = new Date(windowEnd.getTime() - config.primaryLookbackHours * 60 * 60 * 1000 - config.primaryLookbackDays * 24 * 60 * 60 * 1000);
  const winner = await prisma.dimensionRecord.findFirst({
    where: { storeId, topic, category, key, status: "ACTIVE", windowEnd: { gte: windowStart }, windowStart: { lte: windowEnd }, deletedAt: null },
    orderBy: { computedAt: "desc" },
  });
  const heat = await prisma.latestPriceWinnerHeat.findFirst({
    where: { storeId, topic, category, key },
    orderBy: { measuredAt: "desc" },
  });
  const heatScore = heat ? heat.heatScore : 0;
  return { heatScore, status: heat ? heat.status : "STALE" };
}
