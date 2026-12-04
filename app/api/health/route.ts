import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { SCRAPED_SUPPLIER_MEDIA_ENABLED } from "@/lib/catalog/scraped-media-gate";

// Release identity must be read from the running process, not frozen into a
// statically generated route during the build.
export const dynamic = "force-dynamic";

export async function GET() {
  const clerkPublishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const clerkSecretKey = process.env.CLERK_SECRET_KEY;
  // The packaged-runtime smoke test proves the release can boot with its CI
  // credentials. Production deployment never sets this marker and therefore
  // continues to require live Clerk keys.
  // Live keys are required in production. A staging or packaged runtime may
  // run production code with test keys, and says so explicitly: an uptime or
  // release gate must not read a healthy stack as unauthorised.
  const testKeysAllowed = process.env.HV_ALLOW_TEST_KEYS === "1";
  const authorizationConfigured = testKeysAllowed
    ? Boolean(clerkPublishableKey && clerkSecretKey)
    : process.env.NODE_ENV === "production" && process.env.HV_RELEASE_SMOKE !== "1"
      ? clerkPublishableKey?.startsWith("pk_live_") && clerkSecretKey?.startsWith("sk_live_")
      : Boolean(clerkPublishableKey && clerkSecretKey);
  if (!authorizationConfigured) {
    return NextResponse.json({
      ok: false,
      service: "hotelsvendors",
      version: "v2",
      releaseId: process.env.HV_RELEASE_ID ?? null,
      sourceCommit: process.env.HV_SOURCE_SHA ?? null,
      authorization: "unavailable",
      time: new Date().toISOString(),
    }, { status: 503 });
  }

  try {
    const relations = await prisma.$queryRaw<Array<Record<string, string | null>>>`
      SELECT
        to_regclass('public."User"')::text AS "user",
        to_regclass('public."Product"')::text AS "product",
        to_regclass('public."RfqRequest"')::text AS "rfq",
        to_regclass('public."ProcurementQuote"')::text AS "quote",
        to_regclass('public."Order"')::text AS "order",
        to_regclass('public."GoodsReceiptNote"')::text AS "goodsReceipt",
        to_regclass('public."EvidenceRecord"')::text AS "evidence",
        to_regclass('public."AuditLog"')::text AS "audit"`;
    const requiredRelations = ["user", "product", "rfq", "quote", "order", "goodsReceipt", "evidence", "audit"];
    if (!relations[0] || requiredRelations.some((relation) => !relations[0][relation])) {
      throw new Error("PRODUCTION_SCHEMA_NOT_READY");
    }
  } catch {
    return NextResponse.json({
      ok: false,
      service: "hotelsvendors",
      version: "v2",
      releaseId: process.env.HV_RELEASE_ID ?? null,
      sourceCommit: process.env.HV_SOURCE_SHA ?? null,
      database: "unavailable",
      authorization: "configured",
      time: new Date().toISOString(),
    }, { status: 503 });
  }

  return NextResponse.json({
    ok: true,
    service: "hotelsvendors",
    version: "v2",
    releaseId: process.env.HV_RELEASE_ID ?? null,
    sourceCommit: process.env.HV_SOURCE_SHA ?? null,
    database: "ready",
    authorization: "configured",
    // Boolean from the same gate the public pages use. The deploy gate refuses
    // a candidate that does not report exactly false. No env value is exposed.
    scrapedMedia: SCRAPED_SUPPLIER_MEDIA_ENABLED,
    time: new Date().toISOString(),
  });
}
