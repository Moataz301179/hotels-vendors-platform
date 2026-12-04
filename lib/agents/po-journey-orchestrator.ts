/**
 * PO Journey Orchestrator — single source of truth for purchase-order lifecycle across 4 pillars.
 *
 * HotelsVendors is a technical data orchestrator: it does NOT hold, transfer or
 * lend cash. This orchestrator correlates events across pillars, emits role-specific
 * next-action signals, and enforces sealed boundaries between pillars.
 *
 * Pillars (natively unrelated, correlated only by POJourneyEvent / correlationId):
 *   PROCUREMENT   — Hotel demand → RFQ → Supplier quote → Order
 *   APPROVAL      — Payment guarantee → Admin/GM approval → Confirmation
 *   LOGISTICS     — Carrier assignment → Shipment → Delivery evidence
 *   PAYMENT       — ETA invoice → Factoring referral → Disbursement → Settlement
 *
 * Every transition writes a hash-chained POJourneyEvent. Pillars never read
 * each other's data; the orchestrator only correlates via correlationId.
 */

import { createHash } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";

export const LIABILITY_DISCLAIMER =
  "HOTELSVENDORS records procurement workflow evidence. External parties retain their own decision, contracting and settlement obligations.";

export type Pillar = "PROCUREMENT" | "APPROVAL" | "LOGISTICS" | "PAYMENT";

export type Phase =
  | "REQUISITION"
  | "RFQ_CREATED"
  | "QUOTE_SUBMITTED"
  | "ORDER_CONFIRMED"
  | "PAYMENT_GUARANTEE_REQUIRED"
  | "PAYMENT_GUARANTEE_SET"
  | "APPROVAL_PENDING"
  | "APPROVAL_GRANTED"
  | "APPROVAL_REJECTED"
  | "CARRIER_ASSIGNED"
  | "SHIPMENT_CREATED"
  | "SHIPMENT_IN_TRANSIT"
  | "DELIVERY_EVIDENCE_UPLOADED"
  | "RECEIPT_ACCEPTED"
  | "ETA_INVOICE_CREATED"
  | "ETA_ACCEPTED"
  | "FUNDING_REFERRAL_CREATED"
  | "FUNDING_DISBURSED"
  | "FUNDING_SETTLED"
  | "DISPUTE_RAISED"
  | "CANCELLED";

export interface POJourneyContext {
  orderId: string;
  tenantId: string;
  hotelId?: string;
  supplierId?: string;
  carrierProfileId?: string;
  factoringCompanyId?: string;
  actorRole: string;
  actorId?: string;
  correlationId: string;
}

export interface TransitionInput {
  context: POJourneyContext;
  pillar: Pillar;
  phase: Phase;
  fromStatus?: string;
  toStatus?: string;
  payload?: Record<string, unknown>;
  slaDeadlineAt?: Date;
}

export interface JourneyState {
  correlationId: string;
  orderId: string;
  currentPhase: Phase;
  currentPillar: Pillar;
  lastEventId: string;
  events: POJourneyEvent[];
}

export interface POJourneyEvent {
  id: string;
  orderId: string;
  tenantId: string;
  hotelId: string | null;
  supplierId: string | null;
  carrierProfileId: string | null;
  factoringCompanyId: string | null;
  pillar: string;
  phase: string;
  actorRole: string;
  actorId: string | null;
  fromStatus: string | null;
  toStatus: string | null;
  payload: Record<string, unknown>;
  evidenceHash: string;
  previousEventId: string | null;
  correlationId: string;
  slaDeadlineAt: Date | null;
  slaBreachedAt: Date | null;
  disclaimer: string;
  createdAt: Date;
}

/**
 * Compute hash for hash-chained audit trail.
 */
function computeEventHash(
  previousHash: string,
  event: Omit<POJourneyEvent, "evidenceHash" | "id" | "createdAt">
): string {
  const content = JSON.stringify({ previousHash, ...event }, Object.keys(event).sort());
  return createHash("sha256").update(content).digest("hex");
}

/**
 * PO Journey Orchestrator — records transitions, emits role signals, enforces boundaries.
 */
export class POJourneyOrchestrator {
  /**
   * Record a pillar transition and return the new journey event.
   * Does NOT mutate pillar data — only correlates.
   */
  async recordTransition(input: TransitionInput): Promise<POJourneyEvent> {
    const { context, pillar, phase, fromStatus, toStatus, payload = {}, slaDeadlineAt } = input;

    // Get previous event for hash chain
    const prevEvent = await prisma.pOJourneyEvent.findFirst({
      where: { correlationId: context.correlationId },
      orderBy: { createdAt: "desc" },
      select: { id: true, evidenceHash: true },
    });

    const previousEventId = prevEvent?.id ?? null;
    const previousHash = prevEvent?.evidenceHash ?? "genesis";

    // Build event data
    const eventData = {
      orderId: context.orderId,
      tenantId: context.tenantId,
      hotelId: context.hotelId ?? null,
      supplierId: context.supplierId ?? null,
      carrierProfileId: context.carrierProfileId ?? null,
      factoringCompanyId: context.factoringCompanyId ?? null,
      pillar,
      phase,
      actorRole: context.actorRole,
      actorId: context.actorId ?? null,
      fromStatus: fromStatus ?? null,
      toStatus: toStatus ?? null,
      payload,
      previousEventId,
      correlationId: context.correlationId,
      slaDeadlineAt: slaDeadlineAt ?? null,
      slaBreachedAt: null,
      disclaimer: LIABILITY_DISCLAIMER,
    };

    const evidenceHash = computeEventHash(previousHash, eventData);

    const created = await prisma.pOJourneyEvent.create({
      data: {
        ...eventData,
        evidenceHash,
        payload: eventData.payload as unknown as Prisma.InputJsonValue,
      },
    });

    // Emit role-specific next-action signal (non-blocking)
    this.emitRoleSignal(created).catch((err) => {
      console.error("[POJourney] role signal emit failed:", err);
    });

    return this.mapEvent(created);
  }

  /**
   * Server-derived identity for a correlationId. Persisted events are the only
   * authority for which tenant and order a journey belongs to; a client-supplied
   * correlationId is never treated as proof of access.
   */
  async getJourneyTenant(correlationId: string): Promise<{ tenantId: string; orderId: string } | null> {
    const first = await prisma.pOJourneyEvent.findFirst({
      where: { correlationId },
      orderBy: { createdAt: "asc" },
      select: { tenantId: true, orderId: true },
    });
    return first ? { tenantId: first.tenantId, orderId: first.orderId } : null;
  }

  /**
   * Get full journey for a correlationId (audit view).
   */
  async getJourney(correlationId: string, tenantId?: string): Promise<JourneyState> {
    const events = await prisma.pOJourneyEvent.findMany({
      where: { correlationId, ...(tenantId ? { tenantId } : {}) },
      orderBy: { createdAt: "asc" },
    });
    const mapped = events.map(this.mapEvent);
    return {
      correlationId,
      orderId: events[0]?.orderId ?? "",
      currentPhase: mapped[mapped.length - 1]?.phase as Phase,
      currentPillar: mapped[mapped.length - 1]?.pillar as Pillar,
      lastEventId: mapped[mapped.length - 1]?.id ?? "",
      events: mapped,
    };
  }

  /**
   * Get role-specific next actions for a given PO.
   */
  async getRoleNextActions(correlationId: string, role: string, tenantId?: string): Promise<RoleSignal[]> {
    const journey = await this.getJourney(correlationId, tenantId);
    return this.computeRoleSignals(journey, role);
  }

  /**
   * Check if a pillar can proceed (SLA, dependencies, sealed boundaries).
   */
  async canProceed(context: POJourneyContext, pillar: Pillar): Promise<{ can: boolean; reason?: string }> {
    const journey = await this.getJourney(context.correlationId);

    // Sealed boundary: PROCUREMENT cannot read PAYMENT data, LOGISTICS cannot read APPROVAL data
    if (!this.isPillarAllowedForRole(pillar, context.actorRole)) {
      return { can: false, reason: `ROLE_BOUNDARY_VIOLATION: ${context.actorRole} cannot trigger ${pillar} transitions` };
    }

    // SLA checks
    const pendingEvents = journey.events.filter(
      (e) => e.slaDeadlineAt && !e.slaBreachedAt && new Date(e.slaDeadlineAt) < new Date()
    );
    if (pendingEvents.length > 0) {
      return { can: false, reason: "SLA_BREACHED" };
    }

    // Dependency checks per pillar
    return this.checkPillarDependencies(pillar, journey);
  }

  /**
   * Mark SLA breach for an event.
   */
  async markSLABreach(eventId: string): Promise<void> {
    await prisma.pOJourneyEvent.update({
      where: { id: eventId },
      data: { slaBreachedAt: new Date() },
    });
  }

  // ---- Internal ----

  private mapEvent(e: any): POJourneyEvent {
    return {
      id: e.id,
      orderId: e.orderId,
      tenantId: e.tenantId,
      hotelId: e.hotelId,
      supplierId: e.supplierId,
      carrierProfileId: e.carrierProfileId,
      factoringCompanyId: e.factoringCompanyId,
      pillar: e.pillar,
      phase: e.phase,
      actorRole: e.actorRole,
      actorId: e.actorId,
      fromStatus: e.fromStatus,
      toStatus: e.toStatus,
      payload: e.payload,
      evidenceHash: e.evidenceHash,
      previousEventId: e.previousEventId,
      correlationId: e.correlationId,
      slaDeadlineAt: e.slaDeadlineAt,
      slaBreachedAt: e.slaBreachedAt,
      disclaimer: e.disclaimer,
      createdAt: e.createdAt,
    };
  }

  private isPillarAllowedForRole(pillar: Pillar, role: string): boolean {
    const allowed: Record<string, Pillar[]> = {
      HOTEL: ["PROCUREMENT", "APPROVAL"],
      SUPPLIER: ["PROCUREMENT", "PAYMENT"],
      SHIPPING: ["LOGISTICS"],
      FACTORING: ["PAYMENT"],
      ADMIN: ["PROCUREMENT", "APPROVAL", "LOGISTICS", "PAYMENT"],
    };
    return allowed[role]?.includes(pillar) ?? false;
  }

  private checkPillarDependencies(pillar: Pillar, journey: JourneyState): { can: boolean; reason?: string } {
    const phases = journey.events.map((e) => e.phase);

    switch (pillar) {
      case "PROCUREMENT":
        return { can: true }; // Always can start
      case "APPROVAL":
        if (!phases.includes("ORDER_CONFIRMED")) {
          return { can: false, reason: "DEPENDENCY: ORDER_CONFIRMED required before APPROVAL" };
        }
        return { can: true };
      case "LOGISTICS":
        if (!phases.includes("APPROVAL_GRANTED") && !phases.includes("ORDER_CONFIRMED")) {
          return { can: false, reason: "DEPENDENCY: APPROVAL_GRANTED or ORDER_CONFIRMED required before LOGISTICS" };
        }
        return { can: true };
      case "PAYMENT":
        if (!phases.includes("RECEIPT_ACCEPTED")) {
          return { can: false, reason: "DEPENDENCY: RECEIPT_ACCEPTED required before PAYMENT" };
        }
        return { can: true };
      default:
        return { can: true };
    }
  }

  private computeRoleSignals(journey: JourneyState, role: string): RoleSignal[] {
    const signals: RoleSignal[] = [];
    const phases = new Set(journey.events.map((e) => e.phase));
    const latestEvent = journey.events[journey.events.length - 1];

    if (!latestEvent) return signals;

    // Hotel Buyer signals
    if (role === "HOTEL") {
      if (!phases.has("RFQ_CREATED")) {
        signals.push({ type: "ACTION_REQUIRED", action: "CREATE_RFQ", pillar: "PROCUREMENT", message: "Create a sealed requirement to start sourcing" });
      } else if (!phases.has("QUOTE_SUBMITTED")) {
        signals.push({ type: "WAITING", pillar: "PROCUREMENT", message: "Waiting for supplier quotes" });
      } else if (!phases.has("ORDER_CONFIRMED")) {
        signals.push({ type: "ACTION_REQUIRED", action: "ACCEPT_QUOTE", pillar: "PROCUREMENT", message: "Accept a supplier quote to create the order" });
      } else if (!phases.has("PAYMENT_GUARANTEE_SET")) {
        signals.push({ type: "ACTION_REQUIRED", action: "SET_PAYMENT_GUARANTEE", pillar: "APPROVAL", message: "Record payment guarantee to unlock approval" });
      } else if (!phases.has("APPROVAL_GRANTED")) {
        signals.push({ type: "WAITING", pillar: "APPROVAL", message: "Waiting for approval authority" });
      } else if (!phases.has("RECEIPT_ACCEPTED")) {
        signals.push({ type: "ACTION_REQUIRED", action: "RECEIVE_DELIVERY", pillar: "LOGISTICS", message: "Use HOVIN to record receiving" });
      } else {
        signals.push({ type: "COMPLETE", message: "Purchase order journey complete" });
      }
    }

    // Supplier signals
    if (role === "SUPPLIER") {
      if (!phases.has("RFQ_CREATED")) {
        signals.push({ type: "WAITING", pillar: "PROCUREMENT", message: "No active RFQs for your categories" });
      } else if (!phases.has("QUOTE_SUBMITTED")) {
        signals.push({ type: "ACTION_REQUIRED", action: "SUBMIT_QUOTE", pillar: "PROCUREMENT", message: "Submit quote with dual prices (credit/cash) and buffer" });
      } else if (!phases.has("ORDER_CONFIRMED")) {
        signals.push({ type: "WAITING", pillar: "PROCUREMENT", message: "Waiting for buyer to accept quote" });
      } else if (!phases.has("FUNDING_REFERRAL_CREATED")) {
        signals.push({ type: "ACTION_REQUIRED", action: "CREATE_FUNDING_REFERRAL", pillar: "PAYMENT", message: "Refer accepted invoice to factoring for 48h payment" });
      } else if (!phases.has("FUNDING_DISBURSED")) {
        signals.push({ type: "WAITING", pillar: "PAYMENT", message: "Factoring referral under review" });
      } else if (!phases.has("FUNDING_SETTLED")) {
        signals.push({ type: "COMPLETE", message: "Supplier payment settled" });
      }
    }

    // Carrier signals
    if (role === "SHIPPING") {
      if (!phases.has("CARRIER_ASSIGNED")) {
        signals.push({ type: "WAITING", pillar: "LOGISTICS", message: "No carrier assignments yet" });
      } else if (!phases.has("SHIPMENT_CREATED")) {
        signals.push({ type: "ACTION_REQUIRED", action: "CREATE_SHIPMENT", pillar: "LOGISTICS", message: "Create shipment plan for assigned order" });
      } else if (!phases.has("DELIVERY_EVIDENCE_UPLOADED")) {
        signals.push({ type: "ACTION_REQUIRED", action: "UPLOAD_EVIDENCE", pillar: "LOGISTICS", message: "Upload delivery evidence (POD, photos)" });
      } else {
        signals.push({ type: "COMPLETE", message: "Delivery complete, awaiting receiving confirmation" });
      }
    }

    // Funder signals
    if (role === "FACTORING") {
      if (!phases.has("FUNDING_REFERRAL_CREATED")) {
        signals.push({ type: "WAITING", pillar: "PAYMENT", message: "No funding referrals pending" });
      } else if (!phases.has("FUNDING_DISBURSED")) {
        signals.push({ type: "ACTION_REQUIRED", action: "REVIEW_AND_DISBURSE", pillar: "PAYMENT", message: "Review referral, verify ETA + facility, disburse if gates pass" });
      } else if (!phases.has("FUNDING_SETTLED")) {
        signals.push({ type: "ACTION_REQUIRED", action: "RECONCILE_SETTLEMENT", pillar: "PAYMENT", message: "Record settlement with provider reference" });
      } else {
        signals.push({ type: "COMPLETE", message: "Funding settled" });
      }
    }

    // Admin sees all
    if (role === "ADMIN") {
      if (latestEvent.slaDeadlineAt && !latestEvent.slaBreachedAt && new Date(latestEvent.slaDeadlineAt) < new Date()) {
        signals.push({ type: "SLA_BREACH", pillar: latestEvent.pillar as Pillar, message: `SLA breached on ${latestEvent.phase} in ${latestEvent.pillar}` });
      }
    }

    return signals;
  }

  private async emitRoleSignal(event: { id: string; tenantId: string; pillar: string; phase: string; correlationId: string; actorRole: string }): Promise<void> {
    await appendAuditEntry({
      entityName: "PO_JOURNEY",
      entityId: event.id,
      actionType: "CREATED",
      tenantId: event.tenantId,
      actorId: null,
      actorRole: event.actorRole,
      changes: {
        pillar: event.pillar,
        phase: event.phase,
        correlationId: event.correlationId,
        disclaimer: LIABILITY_DISCLAIMER,
      },
    });
  }
}

export interface RoleSignal {
  type: "ACTION_REQUIRED" | "WAITING" | "COMPLETE" | "SLA_BREACH";
  action?: string;
  pillar?: Pillar;
  message: string;
}

export const poJourneyOrchestrator = new POJourneyOrchestrator();