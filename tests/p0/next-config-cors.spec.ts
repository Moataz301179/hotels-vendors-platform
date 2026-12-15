import { afterEach, describe, expect, it, vi } from "vitest";

const ORIGINAL = process.env.NEXT_PUBLIC_APP_URL;

async function loadHeaders() {
  vi.resetModules();
  // next.config.ts wraps with Sentry; load the actual config default export shape
  const mod = await import("../../next.config");
  const cfg = mod.default as { headers: () => Promise<Array<{ source: string; headers: Array<{ key: string; value: string }> }>> };
  return cfg.headers();
}

describe("next.config CORS (fail closed)", () => {
  afterEach(() => {
    if (ORIGINAL === undefined) delete process.env.NEXT_PUBLIC_APP_URL;
    else process.env.NEXT_PUBLIC_APP_URL = ORIGINAL;
  });

  it("emits no Access-Control-Allow-Origin when NEXT_PUBLIC_APP_URL is unset", async () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    const rules = await loadHeaders();
    const v1 = rules.find(r => r.source === "/api/v1/:path*");
    expect(v1).toBeTruthy();
    const keys = v1!.headers.map(h => h.key);
    expect(keys).not.toContain("Access-Control-Allow-Origin");
    // other CORS headers still present
    expect(keys).toContain("Access-Control-Allow-Methods");
  });

  it("emits exactly the configured origin when NEXT_PUBLIC_APP_URL is set", async () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://app.hotelsvendors.com";
    const rules = await loadHeaders();
    const v1 = rules.find(r => r.source === "/api/v1/:path*");
    const origin = v1!.headers.find(h => h.key === "Access-Control-Allow-Origin");
    expect(origin?.value).toBe("https://app.hotelsvendors.com");
  });
});
