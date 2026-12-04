import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createHmac, timingSafeEqual } from "crypto";
import { getFunderConnector } from "@/lib/funder/registry";

function verify(raw: string, sig: string | null, secret: string) {
  if (!sig) return false;
  const expected = createHmac("sha256", secret).update(raw).digest("hex");
  const a = Buffer.from(expected); const b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a,b);
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ funderId: string }> }) {
  const { funderId } = await params;
  const connector = getFunderConnector(funderId);
  if (!connector) return NextResponse.json({ error: "Unknown funder" }, { status: 404 });
  const secret = process.env[connector.webhookSecretEnv];
  if (!secret) return NextResponse.json({ error: "Webhook secret not configured" }, { status: 503 });
  const raw = await request.text();
  const sig = request.headers.get("x-funder-signature");
  if (!verify(raw, sig, secret)) return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  const event = JSON.parse(raw) as { type?: string; externalRef?: string; status?: string; tenantId?: string; idempotencyKey?: string };
  if (event.externalRef || event.idempotencyKey) {
    await prisma.financingRequest.updateMany({
      where: { funderId, ...(event.tenantId ? { tenantId: event.tenantId } : {}), ...(event.externalRef ? { externalRef: event.externalRef } : {}), ...(event.idempotencyKey ? { idempotencyKey: event.idempotencyKey } : {}) } as any,
      data: { status: event.status || "PENDING", payload: event as any } as any,
    });
  }
  return NextResponse.json({ ok: true });
}
