/**
 * Quote Lifecycle Queue
 * HotelsVendors Procurement Reliability Layer
 *
 * A quote whose supplier-stated validity window has passed must become
 * EXPIRED, and an RFQ whose sealed response deadline has lapsed must become
 * EXPIRED, without waiting for a human to notice. The write is a conditional
 * updateMany, so a quote/rfq a buyer converts concurrently is never touched.
 *
 * One repeatable BullMQ job per sweep; consumed by one worker process per
 * server (started via instrumentation.ts alongside the ETA worker).
 */

import { Queue, Worker } from "bullmq";
import { getRedisConnection } from "./connection";
import { prisma } from "@/lib/prisma";
import { moveToDeadLetter } from "./dead-letter";
import { notify } from "@/lib/notifications/service";

export const QUOTE_EXPIRY_QUEUE_NAME = "quote-expiry";
/** Run every 15 minutes: tight enough to not leave stale rows around, cheap
 *  enough that every run is two indexed conditional updates. */
export const QUOTE_EXPIRY_SWEEP_INTERVAL_MS = 15 * 60 * 1000;

export const quoteExpiryQueue = new Queue(QUOTE_EXPIRY_QUEUE_NAME, {
  connection: getRedisConnection(),
});

export interface QuoteExpirySweepResult {
  quotesExpired: number;
  rfqsExpired: number;
  /** Buyer in-app notifications recorded for lapsed RFQs this sweep. */
  buyersNotified: number;
  /** Funder assignments escalated as still-PENDING past the timeout window. */
  funderAssignmentsEscalated: number;
}

/** Conditional lifecycle writers. Exported for direct contract testing. */
export async function expireQuotes(): Promise<number> {
  const result = await prisma.procurementQuote.updateMany({
    where: {
      status: "SUBMITTED",
      deletedAt: null,
      validUntil: { not: null, lt: new Date() },
    },
    data: { status: "EXPIRED" },
  });
  return result.count;
}

export async function expireRfqs(): Promise<RfqExpiryOutcome> {
  const now = new Date();
  const result = await prisma.rfqRequest.updateMany({
    where: {
      deletedAt: null,
      responseDeadline: { not: null, lt: now },
      status: { in: ["PENDING", "QUOTED"] },
    },
    data: { status: "EXPIRED" },
  });
  if (result.count === 0) return { rfqsExpired: 0, buyersNotified: 0 };

  // Read the rows the conditional write just moved. The same read is the
  // buyer-notification source: one in-app record per lapsed RFQ, addressed
  // to the buyer who raised the requirement. No external email/SMS/WhatsApp
  // delivery here — the notification service's preference gate still applies,
  // but this path is explicitly IN_APP to keep a sweeper from ever becoming
  // an automated external contact path.
  const expired = await prisma.rfqRequest.findMany({
    where: {
      deletedAt: null,
      responseDeadline: { not: null, lt: now },
      status: "EXPIRED",
    },
    select: { id: true, buyerId: true, tenantId: true, responseDeadline: true, idempotencyKey: true },
    orderBy: { updatedAt: "desc" },
    take: 200,
  });

  let buyersNotified = 0;
  for (const rfq of expired) {
    try {
      await notify({
        tenantId: rfq.tenantId,
        userId: rfq.buyerId,
        type: "SYSTEM",
        channel: "IN_APP",
        subject: "Sourcing request closed",
        body: "Your sealed sourcing request reached its response deadline without converting to a purchase order. Issue a new requirement or record a procurement exception to reuse this specification.",
        entityType: "RFQ",
        entityId: rfq.id,
      });
      buyersNotified += 1;
    } catch (error) {
      // A notification failure must never break the lifecycle sweep or
      // roll back the already-committed status change.
      console.error("[quote-expiry] buyer notification failed for RFQ", rfq.id, error);
    }
  }
  return { rfqsExpired: result.count, buyersNotified };
}

export interface RfqExpiryOutcome {
  rfqsExpired: number;
  buyersNotified: number;
}

/** A funder's decision window. A `PENDING` assignment older than this is escalated. */
export const FUNDER_ASSIGNMENT_TIMEOUT_MS = 24 * 60 * 60 * 1000;
/** Recipients notified per escalated assignment: the hotel requester and the funder's provisioned officer. */
export const FUNDER_ASSIGNMENT_ESCALATION_RECIPIENTS = ["REQUESTER", "FUNDER_OFFICER"] as const;

export interface FunderAssignmentEscalationOutcome {
  assignmentsEscalated: number;
  recipientsNotified: number;
}

/**
 * Find `PENDING` funder assignments whose `selectedAt` is older than the
 * timeout window and escalate them: one in-app record to the hotel requester
 * and one to the funder's provisioned officer (the selectedById, since that
 * is the funder-side actor whose console shows the pending referral).
 * A conditional updateMany means this is read-only — the assignment's status
 * is not changed; only human attention is. Once the funder decides for real
 * or the buyer re-assigns, this row ages past the sweep's view naturally.
 */
export async function escalateTimedOutFunderAssignments(): Promise<FunderAssignmentEscalationOutcome> {
  const cutoff = new Date(Date.now() - FUNDER_ASSIGNMENT_TIMEOUT_MS);
  const timedOut = await prisma.orderFunderAssignment.findMany({
    where: {
      status: "PENDING",
      order: { deletedAt: null },
      selectedAt: { lt: cutoff },
    },
    include: {
      order: { select: { id: true, tenantId: true, requesterId: true, orderNumber: true, status: true, paymentGuaranteed: true } },
    },
    orderBy: { selectedAt: "asc" },
    take: 100,
  });
  if (timedOut.length === 0) return { assignmentsEscalated: 0, recipientsNotified: 0 };

  let recipientsNotified = 0;
  for (const assignment of timedOut) {
    const { order } = assignment;
    if (order.paymentGuaranteed) continue; // Already settled through another path; nothing to escalate.
    const hoursPending = Math.floor((Date.now() - new Date(assignment.selectedAt).getTime()) / 3_600_000);
    const escalationBody = `Funder referral for ${order.orderNumber} has been pending a provider decision for ${hoursPending}h (over the 24h window). The commercial record is unchanged; no payment guarantee is in place. Choose a different funder or follow up with the provider directly.`;
    // Hotel requester — the human whose purchase is blocked.
    try {
      await notify({
        tenantId: order.tenantId,
        userId: order.requesterId,
        type: "SYSTEM",
        channel: "IN_APP",
        subject: "Funder is taking longer than 24h",
        body: escalationBody,
        entityType: "ORDER_FUNDER_ASSIGNMENT",
        entityId: assignment.id,
      });
      recipientsNotified += 1;
    } catch (error) {
      console.error("[quote-expiry] funder escalation hotel notification failed:", assignment.id, error);
    }
    // Funder provisioned officer — the party the hotel selected.
    try {
      await notify({
        tenantId: order.tenantId,
        userId: assignment.selectedById,
        type: "SYSTEM",
        channel: "IN_APP",
        subject: "Your funder review is still pending",
        body: "You have not recorded a provider decision for this referral within the 24h window. Record one now, or the hotel may select a different funder.",
        entityType: "ORDER_FUNDER_ASSIGNMENT",
        entityId: assignment.id,
      });
      recipientsNotified += 1;
    } catch (error) {
      console.error("[quote-expiry] funder escalation funder notification failed:", assignment.id, error);
    }
  }
  return { assignmentsEscalated: timedOut.length, recipientsNotified };
}

export async function runQuoteExpirySweep(): Promise<QuoteExpirySweepResult> {
  const quotesExpired = await expireQuotes();
  const { rfqsExpired, buyersNotified } = await expireRfqs();
  const escalation = await escalateTimedOutFunderAssignments();
  return { quotesExpired, rfqsExpired, buyersNotified, funderAssignmentsEscalated: escalation.assignmentsEscalated };
}

/** Called on server start from instrumentation.ts alongside the ETA worker. */
export async function createQuoteExpiryWorker(): Promise<Worker> {
  // Ensure the repeatable job exists. Job IDs are deterministic, so re-registering
  // on every boot is idempotent and never duplicates the repeatable schedule.
  await quoteExpiryQueue.add("sweep", {}, {
    repeat: { every: QUOTE_EXPIRY_SWEEP_INTERVAL_MS },
    jobId: "quote-expiry-sweep",
    removeOnComplete: { count: 200 },
    removeOnFail: false,
  });

  const worker = new Worker(
    QUOTE_EXPIRY_QUEUE_NAME,
    async () => {
      try {
        return await runQuoteExpirySweep();
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        console.error("[quote-expiry] sweep failed:", reason);
        throw error;
      }
    },
    {
      connection: getRedisConnection(),
      // Conditional updates are cheap. Retrying within the same interval is
      // useless; the next schedule tick retries naturally.
      attempts: 1,
    },
  );
  worker.on("failed", async (job, error) => {
    if (!job) return;
    try {
      await moveToDeadLetter(QUOTE_EXPIRY_QUEUE_NAME, job, error.message, "system");
    } catch (dlqError) {
      console.error("[quote-expiry] DLQ write failed:", dlqError);
    }
  });
  return worker;
}
