import { prisma } from "@/lib/prisma";
import { isoDay, pilotPropertyForActor, type PilotActor } from "./access";

/**
 * Instrumented habit (pilot criterion 4): one deduplicated row per user,
 * property and day the queue is opened. Recorded by the server when the queue
 * page renders, never self-reported.
 */
export async function recordQueueOpen(actor: PilotActor, propertyId: string, now = new Date()) {
  const property = await pilotPropertyForActor(actor, propertyId);
  const day = new Date(isoDay(now) + "T00:00:00.000Z");
  const userId = actor.id ?? "unknown";
  await prisma.pilotHabitEvent.upsert({
    where: { tenantId_propertyId_userId_day_kind: { tenantId: property.tenantId, propertyId: property.id, userId, day, kind: "QUEUE_OPEN" } },
    update: {},
    create: { tenantId: property.tenantId, propertyId: property.id, userId, day, kind: "QUEUE_OPEN" },
  });
}

/** Number of distinct days in [from, to] (inclusive YYYY-MM-DD) on which the queue was opened. */
export function countHabitDays(events: Array<{ day: Date | string }>, from: string, to: string): number {
  const days = new Set<string>();
  for (const event of events) {
    const day = isoDay(event.day);
    if (day >= from && day <= to) days.add(day);
  }
  return days.size;
}
