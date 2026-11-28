import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createHmac, timingSafeEqual } from "crypto";
import { getFunderConnector } from "@/lib/funder/registry";

function verify(raw: string, sig: string | null, secret: string) {
  if (!sig) return false;
  const expected = createHmac("sha256", secret).update(raw).digest("hex");
  const a = Buffer.from(expected); const b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request, { params }: { params: Promise<{ funderId: string }> }) {
  const { funderId } = await params;
  const connector = getFunderConnector(funderId);
  if (!connector) return NextResponse.json({ error: "UNKNOWN_FUNDER" }, { status: 404 });
  const secret = process.env[connector.webhookSecretEnv];
  if (!secret) return NextResponse.json({ error: "WEBHOOK_SECRET_NOT_CONFIGURED" }, { status: 503 });
  const raw = await request.text();
  if (!verify(raw, request.headers.get("x-funder-signature"), secret)) return NextResponse.json({ error: "INVALID_SIGNATURE" }, { status: 401 });
  const event = JSON.parse(raw) as { externalRef?: string; status?: string; tenantId?: string; idempotencyKey?: string; [k: string]: unknown };
  if (event.externalRef || event.idempotencyKey) {
    await prisma.financingRequest.updateMany({
      where: { funderId, ...(event.tenantId ? { tenantId: event.tenantId } : {}), ...(event.externalRef ? { externalRef: event.externalRef } : {}), ...(event.idempotencyKey ? { idempotencyKey: event.idempotencyKey } : {}) },
      data: { status: event.status || "PENDING", payload: event as any },
    });
  }
  return NextResponse.json({ ok: true });
}
