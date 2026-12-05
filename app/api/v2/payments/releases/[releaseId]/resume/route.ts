import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { PrismaReleaseStore } from "@/lib/payments/release/store-prisma";
import { olivReleaseFunder } from "@/lib/payments/release/funder-oliv";
import { resumeRelease } from "@/lib/payments/release";

export async function POST(_req: Request, context: { params: Promise<{ releaseId: string }> }) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const { releaseId } = await context.params;
  const store = new PrismaReleaseStore(prisma);
  const record = await store.getById(releaseId);
  if (!record || record.tenantId !== actor.tenantId) {
    return NextResponse.json({ error: "RELEASE_NOT_FOUND" }, { status: 404 });
  }

  const outcome = await resumeRelease(
    { store, funder: olivReleaseFunder },
    { releaseId, actorId: actor.id }
  );

  if (!outcome.ok) {
    return NextResponse.json(
      { error: outcome.code, message: outcome.message, status: outcome.release?.status },
      { status: outcome.code === "RELEASE_CLOSED" ? 409 : 404 }
    );
  }
  return NextResponse.json({ action: outcome.action, releaseId: outcome.release.id, status: outcome.release.status });
}
