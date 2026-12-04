import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { poJourneyOrchestrator } from "@/lib/agents/po-journey-orchestrator";
import { z } from "zod";

const ROLE_TO_PLATFORM: Record<string, string> = {
  HOTEL: "HOTEL",
  SUPPLIER: "SUPPLIER",
  SHIPPING: "SHIPPING",
  FACTORING: "FACTORING",
  ADMIN: "ADMIN",
};

const transitionSchema = z.object({
  pillar: z.enum(["PROCUREMENT", "APPROVAL", "LOGISTICS", "PAYMENT"]),
  phase: z.string().min(1).max(60),
  fromStatus: z.string().max(60).optional(),
  toStatus: z.string().max(60).optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
  slaHours: z.number().int().positive().max(24 * 30).optional(),
});

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ correlationId: string }> }
) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const { correlationId } = await params;
  // Tenant identity is derived from persisted journey events, not from the
  // client-supplied correlationId or a request header.
  const journey = await poJourneyOrchestrator.getJourneyTenant(correlationId);
  if (!journey || journey.tenantId !== actor.tenantId) {
    return NextResponse.json({ error: "JOURNEY_NOT_FOUND" }, { status: 404 });
  }
  const signals = await poJourneyOrchestrator.getRoleNextActions(correlationId, actor.platformRole, actor.tenantId);
  return NextResponse.json({ role: actor.platformRole, correlationId, signals, disclaimer: "HOTELSVENDORS records procurement workflow evidence. External parties retain their own decision, contracting and settlement obligations." });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ correlationId: string }> }
) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const { correlationId } = await params;
  // A known journey may only be extended by its owning tenant. For a brand-new
  // journey the actor's own tenant is authoritative; the client cannot inject
  // another tenant's orderId via the correlationId.
  const existingJourney = await poJourneyOrchestrator.getJourneyTenant(correlationId);
  if (existingJourney && existingJourney.tenantId !== actor.tenantId) {
    return NextResponse.json({ error: "JOURNEY_NOT_FOUND" }, { status: 404 });
  }

  const parsed = transitionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid transition payload" }, { status: 400 });
  }

  // Role boundary enforcement (sealed boundary):
  const allowed: Record<string, string[]> = {
    HOTEL: ["PROCUREMENT", "APPROVAL"],
    SUPPLIER: ["PROCUREMENT", "PAYMENT"],
    SHIPPING: ["LOGISTICS"],
    FACTORING: ["PAYMENT"],
    ADMIN: ["PROCUREMENT", "APPROVAL", "LOGISTICS", "PAYMENT"],
  };
  if (!allowed[actor.platformRole]?.includes(parsed.data.pillar)) {
    return NextResponse.json(
      { error: "ROLE_BOUNDARY_VIOLATION", detail: `${actor.platformRole} cannot trigger ${parsed.data.pillar} transitions` },
      { status: 403 }
    );
  }

  const event = await poJourneyOrchestrator.recordTransition({
    context: {
      orderId: existingJourney?.orderId ?? correlationId,
      tenantId: existingJourney?.tenantId ?? actor.tenantId,
      actorRole: actor.platformRole,
      actorId: actor.id,
      correlationId,
    },
    pillar: parsed.data.pillar,
    phase: parsed.data.phase as any,
    fromStatus: parsed.data.fromStatus,
    toStatus: parsed.data.toStatus,
    payload: parsed.data.payload ?? {},
    slaDeadlineAt: parsed.data.slaHours
      ? new Date(Date.now() + parsed.data.slaHours * 60 * 60 * 1000)
      : undefined,
  });

  return NextResponse.json({ event }, { status: 201 });
}
