import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { isEgyptianAnaNumber } from "@/lib/marketing/ana-number";
import { GET as whatsapp } from "@/app/whatsapp/route";

const launcher = readFileSync("components/marketing/ana-whatsapp-launcher.tsx", "utf8");
const layout = readFileSync("app/(marketing)/layout.tsx", "utf8");
const original = process.env.ANA_WHATSAPP_NUMBER;

afterEach(() => {
  if (original === undefined) delete process.env.ANA_WHATSAPP_NUMBER;
  else process.env.ANA_WHATSAPP_NUMBER = original;
});

describe("Ana WhatsApp launcher", () => {
  it("only accepts an Egyptian number and rejects a non-Egyptian destination", () => {
    expect(isEgyptianAnaNumber("201012345678")).toBe(true);
    expect(isEgyptianAnaNumber("+20 100 123 4567")).toBe(true);
    expect(isEgyptianAnaNumber("20212345678")).toBe(true);
    expect(isEgyptianAnaNumber("97466299559")).toBe(false);
    expect(isEgyptianAnaNumber("971501234567")).toBe(false);
    expect(isEgyptianAnaNumber("")).toBe(false);
    expect(isEgyptianAnaNumber(undefined)).toBe(false);
  });

  it("is a top-level anchor, not a client-side Link that the CSP blocks on redirect", () => {
    expect(launcher).toContain('<a\n      href="/whatsapp"');
    expect(launcher).not.toContain('from "next/link"');
    expect(launcher).not.toContain("</Link>");
    expect(launcher).toContain("</a>");
  });

  it("is hidden unless an Egyptian number is configured", () => {
    expect(layout).toContain("isEgyptianAnaNumber(process.env.ANA_WHATSAPP_NUMBER) ? <AnaWhatsAppLauncher /> : null");
  });

  it("refuses to redirect to a Qatari number and shows the information page instead", async () => {
    process.env.ANA_WHATSAPP_NUMBER = "97466299559";
    const response = await whatsapp(new Request("https://www.hotelsvendors.com/whatsapp"));
    expect(response.status).toBe(503);
    expect(response.headers.get("location")).toBeNull();
    const body = await response.text();
    expect(body).toContain("Chat with Ana");
    expect(body).not.toContain("wa.me");
  });

  it("redirects to wa.me only for a configured Egyptian number", async () => {
    process.env.ANA_WHATSAPP_NUMBER = "201012345678";
    const response = await whatsapp(new Request("https://www.hotelsvendors.com/whatsapp"));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toMatch(/^https:\/\/wa\.me\/201012345678\?text=/);

    delete process.env.ANA_WHATSAPP_NUMBER;
    const unset = await whatsapp(new Request("https://www.hotelsvendors.com/whatsapp"));
    expect(unset.status).toBe(503);
    expect(unset.headers.get("location")).toBeNull();
  });
});
