/**
 * Procurement + Budgetary — Dimension Store Module (M5).
 *
 * Type-safe Prisma access. `DimensionStoreConfig` has no unique key on
 * `storeId`, so config updates are an explicit tenant-scoped find + update or
 * create. `DimensionStoreTopicConfig` has `@@unique([storeId, topic])`, so a
 * typed compound upsert is valid once the parent config is resolved.
 */
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export async function createStore(tenantId: string, name: string): Promise<{ id: string; name: string; status: string }> {
  if (!tenantId) throw new Error("TENANT_ID_REQUIRED");
  const store = await prisma.dimensionStore.create({ data: { tenantId, name } });
  return { id: store.id, name: store.name, status: String(store.status) };
}

export type DimensionConfigInput = {
  topics: string[];
  primaryLookbackHours?: number;
  primaryLookbackDays?: number;
  fallbackWindowLabel?: string;
  fallbackDays?: number;
  retentionDays?: number;
  heatWindowDays?: number;
};

export async function updateConfig(
  tenantId: string,
  storeId: string,
  opts: DimensionConfigInput,
): Promise<{ id: string; topics: string[] }> {
  if (!tenantId) throw new Error("TENANT_ID_REQUIRED");
  const topics = opts.topics as Prisma.InputJsonValue;
  const existing = await prisma.dimensionStoreConfig.findFirst({
    where: { storeId, tenantId, deletedAt: null },
    select: { id: true },
  });
  if (existing) {
    const updated = await prisma.dimensionStoreConfig.update({
      where: { id: existing.id },
      data: {
        topics,
        ...(opts.primaryLookbackHours !== undefined ? { primaryLookbackHours: opts.primaryLookbackHours } : {}),
        ...(opts.primaryLookbackDays !== undefined ? { primaryLookbackDays: opts.primaryLookbackDays } : {}),
        ...(opts.fallbackWindowLabel !== undefined ? { fallbackWindowLabel: opts.fallbackWindowLabel } : {}),
        ...(opts.fallbackDays !== undefined ? { fallbackDays: opts.fallbackDays } : {}),
        ...(opts.retentionDays !== undefined ? { retentionDays: opts.retentionDays } : {}),
        ...(opts.heatWindowDays !== undefined ? { heatWindowDays: opts.heatWindowDays } : {}),
      },
      select: { id: true, topics: true },
    });
    return { id: updated.id, topics: Array.isArray(updated.topics) ? updated.topics.map(String) : [] };
  }
  const created = await prisma.dimensionStoreConfig.create({
    data: {
      storeId,
      tenantId,
      topics,
      ...(opts.primaryLookbackHours !== undefined ? { primaryLookbackHours: opts.primaryLookbackHours } : {}),
      ...(opts.primaryLookbackDays !== undefined ? { primaryLookbackDays: opts.primaryLookbackDays } : {}),
      ...(opts.fallbackWindowLabel !== undefined ? { fallbackWindowLabel: opts.fallbackWindowLabel } : {}),
      ...(opts.fallbackDays !== undefined ? { fallbackDays: opts.fallbackDays } : {}),
      ...(opts.retentionDays !== undefined ? { retentionDays: opts.retentionDays } : {}),
      ...(opts.heatWindowDays !== undefined ? { heatWindowDays: opts.heatWindowDays } : {}),
    },
    select: { id: true, topics: true },
  });
  return { id: created.id, topics: Array.isArray(created.topics) ? created.topics.map(String) : [] };
}

export async function addTopicConfig(
  storeId: string,
  tenantId: string,
  topic: string,
  categories: string[],
): Promise<{ id: string; topic: string; categories: string[] }> {
  if (!tenantId) throw new Error("TENANT_ID_REQUIRED");
  const config = await prisma.dimensionStoreConfig.findFirst({
    where: { storeId, tenantId, deletedAt: null },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  if (!config) throw new Error("DIMENSION_STORE_CONFIG_REQUIRED");
  const jsonCategories = categories as Prisma.InputJsonValue;
  const row = await prisma.dimensionStoreTopicConfig.upsert({
    where: { storeId_topic: { storeId, topic } },
    update: { categories: jsonCategories },
    create: { storeId, tenantId, topic, categories: jsonCategories, configId: config.id },
  });
  return { id: row.id, topic: row.topic, categories: Array.isArray(row.categories) ? row.categories.map(String) : [] };
}

/** M5.3: compute price-winner heat (Deterministic, 0–100, valid for heatWindowDays). */
export async function computePriceWinnerHeat(
  storeId: string,
  topic: string,
  category: string,
  key: string,
  tenantId?: string,
): Promise<{ heatScore: number | null; status: "ACTIVE" | "STALE" }> {
  const tenantFilter = tenantId ? { tenantId } : {};
  const config = await prisma.dimensionStoreConfig.findFirst({
    where: { storeId, deletedAt: null, ...tenantFilter },
    orderBy: { createdAt: "desc" },
    select: { heatWindowDays: true, primaryLookbackHours: true, primaryLookbackDays: true },
  });
  if (!config) return { heatScore: null, status: "STALE" };
  const windowEnd = new Date();
  const windowStart = new Date(
    windowEnd.getTime() - config.primaryLookbackHours * 60 * 60 * 1000 - config.primaryLookbackDays * 24 * 60 * 60 * 1000,
  );
  await prisma.dimensionRecord.findFirst({
    where: { storeId, topic, category, key, status: "ACTIVE", windowEnd: { gte: windowStart }, windowStart: { lte: windowEnd }, deletedAt: null, ...tenantFilter },
    orderBy: { computedAt: "desc" },
  });
  const heat = await prisma.latestPriceWinnerHeat.findFirst({
    where: { storeId, topic, category, key, ...tenantFilter },
    orderBy: { measuredAt: "desc" },
  });
  return { heatScore: heat?.heatScore ?? null, status: heat ? heat.status : "STALE" };
}
