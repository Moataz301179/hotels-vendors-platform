import { findPropertyForActor, type PlanActor } from "@/lib/requirements/plan";

/** Shared scope rule + error type for the pilot reconciliation pack. */
export type PilotActor = PlanActor & { id?: string; role?: string | null };

export class PilotError extends Error {
  constructor(public code: string, public status: number, message: string) {
    super(message);
    this.name = "PilotError";
  }
}

export const PILOT_CATEGORIES = ["LINEN", "CHEMICALS", "OTHER"] as const;
export type PilotCategory = (typeof PILOT_CATEGORIES)[number];

export const pilotCategorySchema = (value: string) => PILOT_CATEGORIES.includes(value as PilotCategory);

export async function pilotPropertyForActor(actor: PilotActor, propertyId: string) {
  const property = await findPropertyForActor(actor, propertyId);
  if (!property) throw new PilotError("PROPERTY_NOT_FOUND", 404, "Property not found.");
  return property;
}

/** Inclusive YYYY-MM-DD day range rendered as UTC day boundaries [from, to+1). */
export function dayRange(from: string, to: string) {
  const start = new Date(from + "T00:00:00.000Z");
  const end = new Date(new Date(to + "T00:00:00.000Z").getTime() + 86_400_000);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    throw new PilotError("INVALID_PERIOD", 400, "Period must be a valid YYYY-MM-DD range with end on or after start.");
  }
  return { start, end };
}

export function isoDay(value: Date | string): string {
  return (value instanceof Date ? value : new Date(value)).toISOString().slice(0, 10);
}
