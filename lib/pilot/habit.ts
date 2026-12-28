import { prisma } from "@/lib/prisma";
import { isoDay, pilotPropertyForActor, type PilotActor } from "./access";

/**
 * Pilot criterion 4 measures genuine hotel-side procurement engagement.
 * Only these hotel roles count as opening the queue; ADMIN, HV field
 * operations and other platform-side roles are excluded.
 */
export const HABIT_ROLES = ["OWNER", "REGIONAL_GM", "GM", "FINANCIAL_CONTROLLER"] as const;
export type HabitRole = (typeof HABIT_ROLES)[number];

export function countsTowardHabit(actor: { platformRole?: string | null; role?: string | null }): boolean {
  return actor.platformRole === "HOTEL" && HABIT_ROLES.includes(actor.role as HabitRole);
}

/**
 * Instrumented habit: one deduplicated row per eligible hotel user, property
 * and UTC day the queue is opened. Recorded by the server (via the client sync
 * call after mount), never self-reported.
 */
export async function recordQueueOpen(actor: PilotActor, propertyId: string, now = new Date()) {
  const property = await pilotPropertyForActor(actor, propertyId);
  if (!countsTowardHabit(actor) || !actor.id) return { recorded: false as const };
  const day = new Date(isoDay(now) + "T00:00:00.000Z");
  await prisma.pilotHabitEvent.upsert({
    where: { tenantId_propertyId_userId_day_kind: { tenantId: property.tenantId, propertyId: property.id, userId: actor.id, day, kind: "QUEUE_OPEN" } },
    update: {},
    create: { tenantId: property.tenantId, propertyId: property.id, userId: actor.id, day, kind: "QUEUE_OPEN" },
  });
  return { recorded: true as const };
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
