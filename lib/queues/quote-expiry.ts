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

export async function expireRfqs(): Promise<number> {
  const result = await prisma.rfqRequest.updateMany({
    where: {
      deletedAt: null,
      responseDeadline: { not: null, lt: new Date() },
      status: { in: ["PENDING", "QUOTED"] },
    },
    data: { status: "EXPIRED" },
  });
  return result.count;
}

export async function runQuoteExpirySweep(): Promise<QuoteExpirySweepResult> {
  const quotesExpired = await expireQuotes();
  const rfqsExpired = await expireRfqs();
  return { quotesExpired, rfqsExpired };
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
