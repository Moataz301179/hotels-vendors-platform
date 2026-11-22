import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it, vi } from "vitest";

// The single funder boundary is server-only; tests resolve it in a Node context.
vi.mock("server-only", () => ({}));

import {
  generateOlivCheckoutUrl,
  generateOlivHotelReferralUrl,
  generateOlivReferralUrl,
} from "@/lib/payments/oliv/index";
import { generateOlivCheckoutUrl as generateReferralOnlyUrl } from "@/lib/payments/oliv-checkout";
import { buildFunderReferralIntent } from "@/lib/dropshipping/aggregator";

const pii = {
  supplierName: "Cairo Hospitality Trading",
  supplierEmail: "owner.supplier@example.test",
  hotelEmail: "procurement.manager@example.test",
  hotelName: "Nile View Hotel Group",
  taxId: "TRN-123456789",
  orderId: "order-private-8842",
  invoiceId: "invoice-private-4410",
  itemName: "Guest shampoo, single use",
};

function assertNoPii(url: string) {
  for (const value of Object.values(pii)) {
    expect(url, `URL must not carry ${value}`).not.toContain(value);
  }
  expect(url).not.toMatch(/amount=|invoice=|order=|email=|taxId=|hotelName=|items=|etaToken=/i);
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

describe("funder URL PII containment", () => {
  it("keeps supplier identity, hotel identity and commercial data out of every referral URL", () => {
    const supplierUrl = generateOlivReferralUrl({
      orderId: pii.orderId,
      invoiceId: pii.invoiceId,
      supplierId: "supplier-private-123",
      supplierName: pii.supplierName,
      supplierEmail: pii.supplierEmail,
      amount: 125000,
      currency: "EGP",
      invoiceNumber: "INV-2026-778",
      hotelName: pii.hotelName,
    });
    const hotelUrl = generateOlivHotelReferralUrl({
      hotelId: "hotel-private-456",
      hotelName: pii.hotelName,
      hotelEmail: pii.hotelEmail,
      taxId: pii.taxId,
      propertyType: "CHAIN",
      numberOfProperties: "15",
      financingType: "factoring",
    });
    const orderUrl = generateOlivCheckoutUrl({
      hotelId: "hotel-private-456",
      hotelName: pii.hotelName,
      orderId: pii.orderId,
      amount: 125000,
      currency: "EGP",
      items: [{ name: pii.itemName, quantity: 40, price: 25 }],
    });

    for (const url of [supplierUrl, hotelUrl, orderUrl]) {
      assertNoPii(url);
      const parsed = new URL(url);
      expect([...parsed.searchParams.keys()]).toEqual(["ref"]);
      expect(parsed.searchParams.get("ref")).not.toContain("supplier-private-123");
      expect(parsed.searchParams.get("ref")).not.toContain(pii.taxId);
      expect(parsed.searchParams.get("ref")).not.toBe("CHV000");
    }
  });

  it("resolves the dormant checkout shim to a referral-only handoff with no money movement", async () => {
    const result = await generateReferralOnlyUrl({
      orderId: pii.orderId,
      amount: 125000,
      currency: "EGP",
      hotelId: "hotel-private-456",
      hotelName: pii.hotelName,
      returnUrl: "https://buyer.example.test/return",
      items: [{ name: pii.itemName, quantity: 40, price: 25 }],
    });

    expect(result.moneyMoved).toBe(false);
    expect(result).not.toHaveProperty("checkoutUrl");
    assertNoPii(result.referralUrl);
    expect(new URL(result.referralUrl).searchParams.get("ref")).toBe(result.reference);
  });

  it("builds a funder referral intent without payout, settlement or a credential", () => {
    const intent = buildFunderReferralIntent(pii.orderId);
    expect(intent.kind).toBe("FUNDER_REFERRAL");
    expect(intent.moneyMoved).toBe(false);
    assertNoPii(intent.handoffUrl);
    expect(JSON.stringify(intent)).not.toMatch(/CHV000|payout|settlement|disbursement/i);
  });

  it("keeps the raw referral credential in the sole server-side handoff module", () => {
    const root = process.cwd();
    const offenders = ["app", "lib", "components"]
      .flatMap((dir) => sourceFiles(join(root, dir)))
      .filter((file) => readFileSync(file, "utf8").includes("CHV000"))
      .map((file) => relative(root, file));

    expect(offenders).toEqual(["lib/funding/funder-handoff.ts"]);
  });

  it("routes every dormant funder URL generator through the single boundary", () => {
    const adapter = readFileSync(join(process.cwd(), "lib/payments/oliv/index.ts"), "utf8");
    const shim = readFileSync(join(process.cwd(), "lib/payments/oliv-checkout.ts"), "utf8");
    const aggregator = readFileSync(join(process.cwd(), "lib/dropshipping/aggregator.ts"), "utf8");
    for (const source of [adapter, shim, aggregator]) {
      expect(source).toContain("referralHandoffUrl");
    }
    expect(adapter).not.toContain("email: payload.supplierEmail");
    expect(adapter).not.toContain("taxId: payload.taxId");
    expect(shim).not.toContain("OLIV_API_KEY");
    expect(shim).not.toMatch(/api\/v1\/checkout/);
    expect(aggregator).not.toContain("buildOlivPayoutRequest");
  });
});
