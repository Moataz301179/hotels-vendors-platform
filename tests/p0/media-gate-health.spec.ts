import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $queryRaw: vi.fn(async () => [{ user: "u", product: "p", rfq: "r", quote: "q", order: "o", goodsReceipt: "g", evidence: "e", audit: "a" }]),
  },
}));

async function health(flag: string | undefined) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "pk_test_x");
  vi.stubEnv("CLERK_SECRET_KEY", "sk_test_x");
  if (flag === undefined) vi.stubEnv("HV_SCRAPED_SUPPLIER_MEDIA", "");
  else vi.stubEnv("HV_SCRAPED_SUPPLIER_MEDIA", flag);
  const { GET } = await import("@/app/api/health/route");
  const res = await GET();
  return res.json();
}

describe("scraped media gate in /api/health", () => {
  afterEach(() => { vi.unstubAllEnvs(); });

  it("reports scrapedMedia false when the flag is unset or not exactly 1", async () => {
    expect((await health(undefined)).scrapedMedia).toBe(false);
    expect((await health("0")).scrapedMedia).toBe(false);
    expect((await health("true")).scrapedMedia).toBe(false);
  });

  it("reports scrapedMedia true only when the flag is 1, and exposes no env value", async () => {
    const body = await health("1");
    expect(body.scrapedMedia).toBe(true);
    expect(JSON.stringify(body)).not.toContain("HV_SCRAPED_SUPPLIER_MEDIA");
  });
});

describe("deploy workflow media-gate guard placement", () => {
  const yaml = readFileSync(join(process.cwd(), ".github/workflows/deploy-production.yml"), "utf8");

  it("refuses a media-enabled or missing-field candidate in preflight before the switch", () => {
    const healthWait = yaml.indexOf('test -n "${health:-}"');
    const guard = yaml.indexOf("VERIFY_PREFLIGHT_MEDIA_GATE");
    const csp = yaml.indexOf("VERIFY_PREFLIGHT_CSP");
    const rollbackDef = yaml.indexOf("rollback() {");
    expect(healthWait).toBeGreaterThan(-1);
    expect(guard).toBeGreaterThan(healthWait);
    expect(guard).toBeLessThan(csp);
    expect(guard).toBeLessThan(rollbackDef);
    expect(yaml).toContain("if (health.scrapedMedia !== false) throw new Error(\"Candidate application does not report");
  });

  it("fails closed after activation and rolls back, without touching the rollback health check", () => {
    const check = yaml.indexOf("Running release does not report the scraped supplier media gate as off");
    const verifyStart = yaml.indexOf("VERIFY_HEALTH");
    const after = yaml.slice(yaml.lastIndexOf("VERIFY_HEALTH"));
    expect(check).toBeGreaterThan(verifyStart);
    expect(after).toMatch(/then\s+rollback\s+exit 1/);
    // verify_active_release (used by rollback) must not require the new field.
    const activeFn = yaml.slice(yaml.indexOf("verify_active_release()"), yaml.indexOf("restore_active_release()"));
    expect(activeFn).not.toContain("scrapedMedia");
  });
});
