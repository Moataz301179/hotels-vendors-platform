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

export async function runQuoteExpirySweep(): Promise<QuoteExpirySweepResult> {
  const quotesExpired = await expireQuotes();
  const { rfqsExpired, buyersNotified } = await expireRfqs();
  return { quotesExpired, rfqsExpired, buyersNotified };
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
