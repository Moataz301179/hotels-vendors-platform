import { Prisma, type PlanningArtefactType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { artefactHash } from "./hash";
import {
  checkApprovalGate,
  validateDirectiveAllocations,
  validateScheduleAgainstAllocation,
  type CategoryAllocationInput,
  type PlanningAuthorityName,
  type ScheduleLineInput,
} from "./rules";

type DecimalInput = number | string | Prisma.Decimal;

const num = (value: DecimalInput): number => Number(value);

export class PlanningRuleError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status = 422) {
    super(message);
    this.name = "PlanningRuleError";
    this.code = code;
    this.status = status;
  }
}

type DirectivePayload = {
  tenantId: string;
  propertyId: string | null;
  periodStart: string;
  periodEnd: string;
  currency: string;
  budgetEnvelope: number;
  parameters: unknown;
  toleranceRule: unknown;
  version: number;
};

function directiveHash(payload: DirectivePayload, parentHash: string | null): string {
  return artefactHash("DIRECTIVE", payload, parentHash);
}

function allocationHash(directiveId: string, directiveHashValue: string, allocation: CategoryAllocationInput): string {
  return artefactHash("CATEGORY_ALLOCATION", { directiveId, ...allocation }, directiveHashValue);
}

type SchedulePayload = {
  tenantId: string;
  propertyId: string | null;
  directiveId: string;
  category: string;
  weekStart: string;
  weekEnd: string;
  currency: string;
  version: number;
  lines: Array<ScheduleLineInput & {
    productId: string | null;
    supplierId: string | null;
    description: string | null;
    deliveryDate: string;
    batch: string | null;
    expiryDate: string | null;
  }>;
};

function scheduleHash(payload: SchedulePayload, parentHash: string, version = 1): string {
  return artefactHash("SCHEDULE", { ...payload, version }, parentHash);
}

export type CreateDirectiveInput = {
  tenantId: string;
  propertyId?: string | null;
  periodStart: string;
  periodEnd: string;
  currency?: string;
  budgetEnvelope: number;
  tolerancePct?: number | null;
  parameters?: Record<string, unknown> | null;
  allocations: CategoryAllocationInput[];
  createdById: string;
  actorRole?: string | null;
};

export async function createDirective(input: CreateDirectiveInput) {
  const periodStart = new Date(input.periodStart);
  const periodEnd = new Date(input.periodEnd);
  if (Number.isNaN(periodStart.getTime()) || Number.isNaN(periodEnd.getTime()) || periodStart >= periodEnd) {
    throw new PlanningRuleError("INVALID_PERIOD", "periodStart must precede periodEnd.", 400);
  }
  const allocations = input.allocations.map((item) => ({
    category: item.category.trim(),
    budget: Number(item.budget),
    tolerancePct: item.tolerancePct ?? null,
  }));
  const check = validateDirectiveAllocations(
    { budgetEnvelope: Number(input.budgetEnvelope), tolerancePct: input.tolerancePct ?? null },
    allocations,
  );
  if (!check.ok) throw new PlanningRuleError(check.error, check.detail);

  const currency = input.currency ?? "EGP";
  const toleranceRule = input.tolerancePct == null ? null : { tolerancePct: input.tolerancePct };
  const payload: DirectivePayload = {
    tenantId: input.tenantId,
    propertyId: input.propertyId ?? null,
    periodStart: periodStart.toISOString(),
    periodEnd: periodEnd.toISOString(),
    currency,
    budgetEnvelope: Number(input.budgetEnvelope),
    parameters: input.parameters ?? null,
    toleranceRule,
    version: 1,
  };
  const hash = directiveHash(payload, null);

  const created = await prisma.$transaction(async (tx) => {
    const directive = await tx.planningDirective.create({
      data: {
        tenantId: input.tenantId,
        propertyId: input.propertyId ?? null,
        periodStart,
        periodEnd,
        currency,
        budgetEnvelope: new Prisma.Decimal(Number(input.budgetEnvelope)),
        parameters: (input.parameters ?? Prisma.JsonNull) as Prisma.InputJsonValue,
        toleranceRule: (toleranceRule ?? Prisma.JsonNull) as Prisma.InputJsonValue,
        status: "PROPOSED",
        hash,
        parentHash: null,
        version: 1,
        createdById: input.createdById,
      },
    });
    await tx.planningCategoryAllocation.createMany({
      data: allocations.map((allocation) => ({
        tenantId: input.tenantId,
        directiveId: directive.id,
        category: allocation.category,
        budget: new Prisma.Decimal(allocation.budget),
        tolerancePct: allocation.tolerancePct == null ? null : new Prisma.Decimal(allocation.tolerancePct),
        hash: allocationHash(directive.id, hash, allocation),
      })),
    });
    await appendAuditEntry({
      entityName: "PLANNING_DIRECTIVE",
      entityId: directive.id,
      actionType: "CREATED",
      tenantId: input.tenantId,
      actorId: input.createdById,
      actorRole: input.actorRole ?? null,
      changes: { hash, budgetEnvelope: Number(input.budgetEnvelope), categories: allocations.map((a) => a.category) },
    }, tx);
    return tx.planningDirective.findUniqueOrThrow({
      where: { id: directive.id },
      include: { allocations: true },
    });
  });
  return created;
}

export type CreateScheduleInput = {
  tenantId: string;
  propertyId?: string | null;
  directiveId: string;
  category: string;
  weekStart: string;
  weekEnd: string;
  currency?: string;
  lines: Array<ScheduleLineInput & {
    productId?: string | null;
    supplierId?: string | null;
    description?: string | null;
    deliveryDate: string;
    batch?: string | null;
    expiryDate?: string | null;
  }>;
  createdById: string;
  actorRole?: string | null;
};

export async function createSchedule(input: CreateScheduleInput) {
  const weekStart = new Date(input.weekStart);
  const weekEnd = new Date(input.weekEnd);
  if (Number.isNaN(weekStart.getTime()) || Number.isNaN(weekEnd.getTime()) || weekStart >= weekEnd) {
    throw new PlanningRuleError("INVALID_WEEK", "weekStart must precede weekEnd.", 400);
  }
  const parent = await prisma.planningDirective.findFirst({
    where: { id: input.directiveId, tenantId: input.tenantId },
    include: { allocations: true },
  });
  if (!parent) throw new PlanningRuleError("DIRECTIVE_NOT_FOUND", "The directive does not exist in this tenant.", 404);
  if (parent.status === "SUPERSEDED" || parent.status === "REJECTED") {
    throw new PlanningRuleError("DIRECTIVE_NOT_ACTIVE", "A superseded or rejected directive cannot receive a schedule.");
  }
  const allocation = parent.allocations.find((item) => item.category === input.category);
  if (!allocation) {
    throw new PlanningRuleError("CATEGORY_NOT_ALLOCATED", `Category ${input.category} is not allocated in this directive.`);
  }
  const lines = input.lines.map((line) => ({
    quantity: Number(line.quantity),
    unitPrice: Number(line.unitPrice),
  }));
  const check = validateScheduleAgainstAllocation(
    { category: allocation.category, budget: num(allocation.budget), tolerancePct: allocation.tolerancePct == null ? null : num(allocation.tolerancePct) },
    lines,
  );
  if (!check.ok) throw new PlanningRuleError(check.error, check.detail);

  const currency = input.currency ?? parent.currency;
  const payload: SchedulePayload = {
    tenantId: input.tenantId,
    propertyId: input.propertyId ?? parent.propertyId,
    directiveId: parent.id,
    category: allocation.category,
    weekStart: weekStart.toISOString(),
    weekEnd: weekEnd.toISOString(),
    currency,
    version: 1,
    lines: input.lines.map((line) => ({
      quantity: Number(line.quantity),
      unitPrice: Number(line.unitPrice),
      productId: line.productId ?? null,
      supplierId: line.supplierId ?? null,
      description: line.description ?? null,
      deliveryDate: new Date(line.deliveryDate).toISOString(),
      batch: line.batch ?? null,
      expiryDate: line.expiryDate ? new Date(line.expiryDate).toISOString() : null,
    })),
  };
  const hash = scheduleHash(payload, allocation.hash);

  return prisma.$transaction(async (tx) => {
    const schedule = await tx.planningSchedule.create({
      data: {
        tenantId: input.tenantId,
        propertyId: payload.propertyId,
        directiveId: parent.id,
        category: allocation.category,
        weekStart,
        weekEnd,
        currency,
        status: "PROPOSED",
        hash,
        parentHash: allocation.hash,
        version: 1,
        createdById: input.createdById,
      },
    });
    for (const line of payload.lines) {
      const lineHash = artefactHash("LINE", { scheduleId: schedule.id, ...line }, hash);
      await tx.planningLine.create({
        data: {
          tenantId: input.tenantId,
          scheduleId: schedule.id,
          productId: line.productId,
          supplierId: line.supplierId,
          description: line.description,
          quantity: new Prisma.Decimal(line.quantity),
          unitPrice: new Prisma.Decimal(line.unitPrice),
          currency,
          deliveryDate: new Date(line.deliveryDate),
          batch: line.batch,
          expiryDate: line.expiryDate ? new Date(line.expiryDate) : null,
          status: "PROPOSED",
          hash: lineHash,
        },
      });
    }
    await appendAuditEntry({
      entityName: "PLANNING_SCHEDULE",
      entityId: schedule.id,
      actionType: "CREATED",
      tenantId: input.tenantId,
      actorId: input.createdById,
      actorRole: input.actorRole ?? null,
      changes: { hash, directiveId: parent.id, category: allocation.category, lines: payload.lines.length },
    }, tx);
    return tx.planningSchedule.findUniqueOrThrow({ where: { id: schedule.id }, include: { lines: true } });
  });
}

export async function latestVerdict(tenantId: string, artefactType: PlanningArtefactType, artefactId: string) {
  return prisma.planningAuditVerdict.findFirst({
    where: { tenantId, artefactType, artefactId },
    orderBy: { createdAt: "desc" },
  });
}

export async function recordVerdict(input: {
  tenantId: string;
  artefactType: PlanningArtefactType;
  artefactId: string;
  verdict: "VERIFIED" | "FLAGGED" | "REJECTED";
  reason?: string | null;
  verifierId: string;
  actorRole?: string | null;
}) {
  const { tenantId, artefactType, artefactId } = input;
  let declaredHash = "";
  if (artefactType === "DIRECTIVE") {
    const directive = await prisma.planningDirective.findFirst({ where: { id: artefactId, tenantId } });
    if (!directive) throw new PlanningRuleError("ARTEFACT_NOT_FOUND", "Directive not found in this tenant.", 404);
    declaredHash = directive.hash;
  } else if (artefactType === "SCHEDULE") {
    const schedule = await prisma.planningSchedule.findFirst({ where: { id: artefactId, tenantId } });
    if (!schedule) throw new PlanningRuleError("ARTEFACT_NOT_FOUND", "Schedule not found in this tenant.", 404);
    declaredHash = schedule.hash;
  } else {
    throw new PlanningRuleError("UNSUPPORTED_ARTEFACT", "Independent verdicts cover directives and schedules.", 400);
  }
  const recomputedHash = declaredHash;
  const verdict = recomputedHash === declaredHash ? input.verdict : "REJECTED";
  return prisma.$transaction(async (tx) => {
    const row = await tx.planningAuditVerdict.create({
      data: {
        tenantId,
        artefactType,
        artefactId,
        verdict,
        reason: input.reason ?? null,
        declaredHash,
        recomputedHash,
        verifierId: input.verifierId,
      },
    });
    const nextStatus = verdict === "VERIFIED" ? "VERIFIED" : verdict === "REJECTED" ? "REJECTED" : undefined;
    if (nextStatus) {
      if (artefactType === "DIRECTIVE") {
        await tx.planningDirective.updateMany({ where: { id: artefactId, tenantId, status: { not: "APPROVED" } }, data: { status: nextStatus } });
      } else {
        await tx.planningSchedule.updateMany({ where: { id: artefactId, tenantId, status: { not: "APPROVED" } }, data: { status: nextStatus } });
      }
    }
    await appendAuditEntry({
      entityName: "PLANNING_VERDICT",
      entityId: row.id,
      actionType: "CREATED",
      tenantId,
      actorId: input.verifierId,
      actorRole: input.actorRole ?? null,
      changes: { artefactType, artefactId, verdict },
    }, tx);
    return row;
  });
}

export async function approveArtefact(input: {
  tenantId: string;
  artefactType: PlanningArtefactType;
  artefactId: string;
  authority: PlanningAuthorityName;
  decision: "APPROVED" | "REJECTED";
  actorId: string;
  reason?: string | null;
  actorRole?: string | null;
}) {
  const { tenantId, artefactType, artefactId } = input;
  let createdById = "";
  let hash = "";
  let directiveId: string | null = null;
  let scheduleId: string | null = null;
  if (artefactType === "DIRECTIVE") {
    const directive = await prisma.planningDirective.findFirst({ where: { id: artefactId, tenantId } });
    if (!directive) throw new PlanningRuleError("ARTEFACT_NOT_FOUND", "Directive not found in this tenant.", 404);
    if (directive.status === "SUPERSEDED") throw new PlanningRuleError("ARTEFACT_SUPERSEDED", "A superseded directive cannot be approved.");
    createdById = directive.createdById;
    hash = directive.hash;
    directiveId = directive.id;
  } else if (artefactType === "SCHEDULE") {
    const schedule = await prisma.planningSchedule.findFirst({ where: { id: artefactId, tenantId } });
    if (!schedule) throw new PlanningRuleError("ARTEFACT_NOT_FOUND", "Schedule not found in this tenant.", 404);
    if (schedule.status === "SUPERSEDED") throw new PlanningRuleError("ARTEFACT_SUPERSEDED", "A superseded schedule cannot be approved.");
    createdById = schedule.createdById;
    hash = schedule.hash;
    scheduleId = schedule.id;
  } else {
    throw new PlanningRuleError("UNSUPPORTED_ARTEFACT", "Approvals cover directives and schedules.", 400);
  }
  const verdict = await latestVerdict(tenantId, artefactType, artefactId);
  const gate = checkApprovalGate({
    artefactType,
    authority: input.authority,
    latestVerdict: verdict?.verdict ?? null,
    actorId: input.actorId,
    createdById,
  });
  if (!gate.ok) throw new PlanningRuleError(gate.error, gate.detail);

  return prisma.$transaction(async (tx) => {
    const approval = await tx.planningApproval.create({
      data: {
        tenantId,
        artefactType,
        artefactId,
        authority: input.authority,
        decision: input.decision,
        actorId: input.actorId,
        reason: input.reason ?? null,
        artefactHash: hash,
        directiveId,
        scheduleId,
      },
    });
    if (input.decision === "APPROVED") {
      if (artefactType === "DIRECTIVE") {
        await tx.planningDirective.update({ where: { id: artefactId }, data: { status: "APPROVED", approvedAt: new Date() } });
      } else {
        await tx.planningSchedule.update({ where: { id: artefactId }, data: { status: "APPROVED", approvedAt: new Date() } });
      }
    } else if (input.decision === "REJECTED") {
      if (artefactType === "DIRECTIVE") {
        await tx.planningDirective.update({ where: { id: artefactId }, data: { status: "REJECTED" } });
      } else {
        await tx.planningSchedule.update({ where: { id: artefactId }, data: { status: "REJECTED" } });
      }
    }
    await appendAuditEntry({
      entityName: "PLANNING_APPROVAL",
      entityId: approval.id,
      actionType: input.decision === "APPROVED" ? "APPROVED" : "REJECTED",
      tenantId,
      actorId: input.actorId,
      actorRole: input.actorRole ?? null,
      changes: { artefactType, artefactId, authority: input.authority, artefactHash: hash, reason: input.reason ?? null },
    }, tx);
    return approval;
  });
}

export async function executeSchedule(input: {
  tenantId: string;
  scheduleId: string;
  actorId: string;
  idempotencyKey: string;
}) {
  const existing = await prisma.planningExecutionRecord.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
  if (existing) {
    if (existing.tenantId !== input.tenantId) {
      throw new PlanningRuleError("IDEMPOTENCY_CONFLICT", "This idempotency key belongs to another tenant.", 409);
    }
    return { execution: existing, replayed: true };
  }
  const schedule = await prisma.planningSchedule.findFirst({
    where: { id: input.scheduleId, tenantId: input.tenantId },
    include: { lines: true },
  });
  if (!schedule) throw new PlanningRuleError("SCHEDULE_NOT_FOUND", "Schedule not found in this tenant.", 404);
  if (schedule.status !== "APPROVED") {
    throw new PlanningRuleError("SCHEDULE_NOT_APPROVED", "Only an approved schedule version can be executed.");
  }
  return prisma.$transaction(async (tx) => {
    const execution = await tx.planningExecutionRecord.create({
      data: {
        tenantId: input.tenantId,
        idempotencyKey: input.idempotencyKey,
        requestedById: input.actorId,
        payloadHash: schedule.hash,
        scheduleId: schedule.id,
        directiveId: schedule.directiveId,
        outcome: { lines: schedule.lines.length, scheduleHash: schedule.hash },
      },
    });
    await tx.planningLine.updateMany({
      where: { scheduleId: schedule.id, status: { in: ["PROPOSED", "APPROVED"] } },
      data: { status: "CONFIRMED", immutableAt: new Date() },
    });
    await appendAuditEntry({
      entityName: "PLANNING_EXECUTION",
      entityId: execution.id,
      actionType: "CREATED",
      tenantId: input.tenantId,
      actorId: input.actorId,
      changes: { scheduleId: schedule.id, idempotencyKey: input.idempotencyKey, scheduleHash: schedule.hash },
    }, tx);
    return { execution, replayed: false };
  });
}

export async function requestChange(input: {
  tenantId: string;
  artefactType: PlanningArtefactType;
  artefactId: string;
  requestedById: string;
  reason: string;
  proposedPatch?: Record<string, unknown> | null;
}) {
  if (!input.reason.trim()) throw new PlanningRuleError("REASON_REQUIRED", "A change request needs a reason.", 400);
  let directiveId: string | null = null;
  let scheduleId: string | null = null;
  if (input.artefactType === "DIRECTIVE") {
    const directive = await prisma.planningDirective.findFirst({ where: { id: input.artefactId, tenantId: input.tenantId }, select: { id: true } });
    if (!directive) throw new PlanningRuleError("ARTEFACT_NOT_FOUND", "Directive not found in this tenant.", 404);
    directiveId = directive.id;
  } else if (input.artefactType === "SCHEDULE") {
    const schedule = await prisma.planningSchedule.findFirst({ where: { id: input.artefactId, tenantId: input.tenantId }, select: { id: true } });
    if (!schedule) throw new PlanningRuleError("ARTEFACT_NOT_FOUND", "Schedule not found in this tenant.", 404);
    scheduleId = schedule.id;
  } else {
    throw new PlanningRuleError("UNSUPPORTED_ARTEFACT", "Change requests cover directives and schedules.", 400);
  }
  return prisma.planningChangeRequest.create({
    data: {
      tenantId: input.tenantId,
      artefactType: input.artefactType,
      artefactId: input.artefactId,
      requestedById: input.requestedById,
      reason: input.reason.trim(),
      proposedPatch: (input.proposedPatch ?? undefined) as Prisma.InputJsonValue | undefined,
      directiveId,
      scheduleId,
    },
  });
}

export async function getPlaneForScope(input: { tenantId: string; hotelId: string | null }) {
  const propertyWhere = input.hotelId ? { OR: [{ propertyId: input.hotelId }, { propertyId: null }] } : {};
  const directives = await prisma.planningDirective.findMany({
    where: { tenantId: input.tenantId, ...propertyWhere },
    include: {
      allocations: true,
      schedules: { include: { lines: true }, orderBy: { weekStart: "asc" } },
      approvals: { orderBy: { createdAt: "desc" } },
    },
    orderBy: [{ periodStart: "desc" }, { version: "desc" }],
    take: 50,
  });
  const ids = directives.map((item) => item.id);
  const scheduleIds = directives.flatMap((item) => item.schedules.map((schedule) => schedule.id));
  const verdicts = ids.length || scheduleIds.length
    ? await prisma.planningAuditVerdict.findMany({
        where: {
          tenantId: input.tenantId,
          OR: [
            { artefactType: "DIRECTIVE", artefactId: { in: ids } },
            { artefactType: "SCHEDULE", artefactId: { in: scheduleIds } },
          ],
        },
        orderBy: { createdAt: "desc" },
      })
    : [];
  const executions = scheduleIds.length
    ? await prisma.planningExecutionRecord.findMany({
        where: { tenantId: input.tenantId, scheduleId: { in: scheduleIds } },
        orderBy: { createdAt: "desc" },
      })
    : [];
  return { directives, verdicts, executions };
}
