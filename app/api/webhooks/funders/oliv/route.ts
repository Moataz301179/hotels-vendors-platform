import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { olivFinanceAdapter } from "@/lib/payments/oliv";
import { PrismaReleaseStore } from "@/lib/payments/release/store-prisma";
import { guardFunderEvent } from "@/lib/payments/release/webhook-guard";
import { sha256Hex } from "@/lib/payments/release/canonical";
import { RELEASE_PATH_DISABLED_BODY, releasePathEnabled } from "@/lib/payments/release/flag";

/**
 * Oliv Finance callback.
 *
 * Order of work: verify the signature, refuse replays and stale events, and only
 * then move release state. An unverified or replayed callback never reaches the
 * release record.
 *
 * ASSUMPTIONS to confirm against Oliv's callback documentation before this is
 * used in production: the signature header name, the presence of an event id,
 * and the timestamp field used for the replay window.
 */
const SIGNATURE_HEADER = "x-oliv-signature";

export async function POST(req: Request) {
  if (!releasePathEnabled()) {
    return NextResponse.json(RELEASE_PATH_DISABLED_BODY, { status: 501 });
  }
  const rawBody = await req.text();
  const signature = req.headers.get(SIGNATURE_HEADER) ?? "";

  const parsed = (() => {
    try {
      return JSON.parse(rawBody) as Record<string, unknown>;
    } catch {
      return null;
    }
  })();
  if (!parsed) return NextResponse.json({ error: "MALFORMED_BODY" }, { status: 400 });

  const verified = await olivFinanceAdapter.handleWebhook({ rawBody, signature });
  const store = new PrismaReleaseStore(prisma);

  const occurredAtRaw = parsed.timestamp ?? parsed.occurred_at;
  const occurredAt = typeof occurredAtRaw === "string" ? new Date(occurredAtRaw) : new Date();
  const eventIdRaw = parsed.event_id ?? parsed.id;
  const eventId = typeof eventIdRaw === "string" && eventIdRaw ? eventIdRaw : sha256Hex(rawBody);

  const guard = await guardFunderEvent(store, {
    funder: "OLIV",
    eventId,
    eventType: String(parsed.event_type ?? parsed.event ?? "UNKNOWN"),
    payload: parsed,
    signatureValid: verified.processed,
    occurredAt: Number.isNaN(occurredAt.getTime()) ? new Date() : occurredAt,
    now: new Date(),
  });

  if (!guard.accepted) {
    return NextResponse.json({ error: guard.reason }, { status: 400 });
  }
  if (guard.duplicate) {
    return NextResponse.json({ accepted: true, duplicate: true });
  }

  const instructionId = verified.instructionId;
  if (!instructionId) {
    return NextResponse.json({ accepted: true, applied: false, reason: "NO_INSTRUCTION_ID" });
  }

  const release = await store.getByFunderInstructionId("OLIV", instructionId);
  if (!release) {
    return NextResponse.json({ accepted: true, applied: false, reason: "NO_RELEASE_RECORD" });
  }

  const status = String(verified.updates?.status ?? "");
  if (status === "DISBURSED" || status === "SETTLED") {
    const confirmedAtRaw = verified.updates?.disbursedAt ?? verified.updates?.settledAt;
    const confirmedAt = typeof confirmedAtRaw === "string" ? new Date(confirmedAtRaw) : new Date();
    try {
      await store.transition(release.id, release.version, ["SUBMITTED", "UNKNOWN_OUTCOME", "SUBMITTING"], "CONFIRMED", {
        confirmedAt: Number.isNaN(confirmedAt.getTime()) ? new Date() : confirmedAt,
        anomaly: release.anomaly === "DOUBLE_RELEASE" ? "DOUBLE_RELEASE" : null,
      });
      await store.appendEvent({
        releaseId: release.id,
        type: "CALLBACK_CONFIRMED",
        actor: "funder-callback",
        body: { eventId, status },
      });
    } catch {
      return NextResponse.json({ accepted: true, applied: false, reason: "STALE_STATE" });
    }
    return NextResponse.json({ accepted: true, applied: true, releaseId: release.id, status: "CONFIRMED" });
  }

  await store.appendEvent({
    releaseId: release.id,
    type: "CALLBACK_OBSERVED",
    actor: "funder-callback",
    body: { eventId, status: status || "UNKNOWN" },
  });
  return NextResponse.json({ accepted: true, applied: false, releaseId: release.id, status: status || "UNKNOWN" });
}
