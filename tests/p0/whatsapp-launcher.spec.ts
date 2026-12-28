import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { GET } from "../../app/whatsapp/route";

/* The floating Ana button links to /whatsapp, never to a raw number. The
   destination is server-only configuration: ANA_WHATSAPP_NUMBER is forwarded
   from GitHub Secrets into the protected runtime env, and no number may be
   committed to the route, the example env file or the workflow. Without it the
   endpoint answers 503 rather than inventing a destination. */
const root = process.cwd();
const original = process.env.ANA_WHATSAPP_NUMBER;

const call = () => GET(new Request("https://www.hotelsvendors.com/whatsapp"));
const MESSAGE = "Hi Ana, I'd like to onboard on HotelsVendors";

afterEach(() => {
  if (original === undefined) delete process.env.ANA_WHATSAPP_NUMBER;
  else process.env.ANA_WHATSAPP_NUMBER = original;
});

describe("Ana WhatsApp launcher", () => {
  it("answers 503 instead of inventing a destination", async () => {
    delete process.env.ANA_WHATSAPP_NUMBER;
    const res = await call();
    expect(res.status).toBe(503);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = await res.text();
    expect(body).toContain("Ana onboarding opens shortly");
    expect(body).not.toMatch(/wa\.me|\d{10,}/);
  });

  it("also refuses a number too short to be international", async () => {
    process.env.ANA_WHATSAPP_NUMBER = "12345";
    const res = await call();
    expect(res.status).toBe(503);
  });

  it("redirects 307 to wa.me when an Egyptian number is configured", async () => {
    process.env.ANA_WHATSAPP_NUMBER = "201012345678";
    const res = await call();
    expect(res.status).toBe(307);
    const location = res.headers.get("location") ?? "";
    expect(location.startsWith("https://wa.me/201012345678?text=")).toBe(true);
    expect(decodeURIComponent(location.slice("https://wa.me/201012345678?text=".length))).toBe(MESSAGE);
  });

  it("refuses a non-Egyptian number instead of sending a hotel to the wrong country", async () => {
    process.env.ANA_WHATSAPP_NUMBER = "97466299559";
    const res = await call();
    expect(res.status).toBe(503);
    expect(res.headers.get("location")).toBeNull();
  });

  it("accepts a formatted Egyptian number and keeps only digits", async () => {
    process.env.ANA_WHATSAPP_NUMBER = "+20 100 123 4567";
    const res = await call();
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("https://wa.me/201001234567?");
  });

  it("keeps the number out of the source, the example env and the workflow", () => {
    const route = readFileSync(join(root, "app/whatsapp/route.ts"), "utf8");
    const example = readFileSync(join(root, ".env.example"), "utf8");
    const workflow = readFileSync(join(root, ".github/workflows/deploy-production.yml"), "utf8");
    expect(route).toContain("process.env.ANA_WHATSAPP_NUMBER");
    expect(route).not.toMatch(/\d{10,}/);
    expect(example).not.toMatch(/\d{10,}/);
    expect(workflow).not.toMatch(/\d{10,}/);
  });

  it("is forwarded from GitHub Secrets into the protected runtime file", () => {
    const workflow = readFileSync(join(root, ".github/workflows/deploy-production.yml"), "utf8");
    expect(workflow).toContain("ANA_WHATSAPP_NUMBER: ${{ secrets.ANA_WHATSAPP_NUMBER }}");
    expect(workflow).toContain(
      'if [ -n "${ANA_WHATSAPP_NUMBER:-}" ]; then printf \'ANA_WHATSAPP_NUMBER=%q\\n\' "$ANA_WHATSAPP_NUMBER"; fi'
    );
  });

  it("documents the launcher and the outbound WhatsApp / OTP variables", () => {
    const example = readFileSync(join(root, ".env.example"), "utf8");
    for (const key of [
      "ANA_WHATSAPP_NUMBER=",
      "WHATSAPP_PROVIDER=",
      "WHATSAPP_BEARER_TOKEN=",
      "WHATSAPP_PHONE_NUMBER_ID=",
      "TWILIO_ACCOUNT_SID=",
      "TWILIO_AUTH_TOKEN=",
      "TWILIO_WHATSAPP_FROM=",
      "TWILIO_VERIFY_SERVICE_SID=",
      "OTP_PROVIDER=",
    ]) {
      expect(example, key).toContain(key);
    }
    expect(example).toMatch(/ANA_WHATSAPP_NUMBER=\s*\n/);
  });
});
