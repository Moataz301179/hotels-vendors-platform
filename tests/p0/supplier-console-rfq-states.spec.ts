import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { loadFailureText, rfqView, submitFailureText } from "@/components/v2/supplier-console";

const source = readFileSync(resolve(process.cwd(), "components/v2/supplier-console.tsx"), "utf8");
const NOW = Date.parse("2026-11-25T12:00:00Z");
const product = { id: "p", name: "Item", sku: "S", unitOfMeasure: "kg" };
const rfq = (over: object = {}) => ({ id: "r1", productId: "p", requestedQty: 5, status: "PENDING", responseDeadline: "2026-11-26T12:00:00Z", product, ...over });
const q = (status: string, rfqId = "r1") => ({ id: "q1", rfqId, status });

describe("supplier RFQ states are derived from this supplier's own quote", () => {
  it('shows read-only guidance on an unanswered RFQ and preserves recorded response states', () => {
    const block = 'QUOTE_SUBMIT_PERMISSION_REQUIRED';
    expect(rfqView(rfq(), [], NOW, block)).toMatchObject({label:'View only',canRespond:false,note:expect.stringContaining('not permitted')});
    expect(rfqView(rfq(), [q('SUBMITTED')], NOW, block).label).toBe('Response submitted');
  });

  it("open with no own quote and an open window awaits a response and can respond", () => {
    expect(rfqView(rfq(), [], NOW)).toMatchObject({ label: "Awaiting your response", canRespond: true });
  });
  it("QUOTED by another vendor does not hide this supplier's response action", () => {
    expect(rfqView(rfq({ status: "QUOTED" }), [q("SUBMITTED", "other")], NOW)).toMatchObject({ label: "Awaiting your response", canRespond: true });
  });
  it("own SUBMITTED quote on an open RFQ is Response submitted", () => {
    expect(rfqView(rfq({ status: "QUOTED" }), [q("SUBMITTED")], NOW)).toMatchObject({ label: "Response submitted", canRespond: false });
  });
  it("awarded only when this supplier's own quote is ACCEPTED", () => {
    expect(rfqView(rfq({ status: "CONVERTED_TO_ORDER" }), [q("ACCEPTED")], NOW).label).toMatch(/^Awarded to you/);
  });
  it("converted RFQ with own SUBMITTED or no quote is neutral Closed, never lost or declined", () => {
    for (const quotes of [[q("SUBMITTED")], []]) {
      const view = rfqView(rfq({ status: "CONVERTED_TO_ORDER" }), quotes, NOW);
      expect(view.label).toBe("Closed");
      expect(JSON.stringify(view)).not.toMatch(/lost|declin|not selected|awarded/i);
    }
  });
  it("open RFQ past its deadline with no own quote is Window closed", () => {
    expect(rfqView(rfq({ responseDeadline: "2026-11-25T11:00:00Z" }), [], NOW)).toMatchObject({ label: "Window closed", canRespond: false });
  });
  it("when the quote list is unavailable nothing is inferred and responding is paused", () => {
    expect(rfqView(rfq(), null, NOW)).toMatchObject({ label: "Response status unavailable", canRespond: false });
  });
  it("an open RFQ without a product cannot be answered", () => {
    expect(rfqView(rfq({ product: null }), [], NOW)).toMatchObject({ canRespond: false, note: "No active product reference" });
  });
});

describe("failures stay distinct and readable", () => {
  it("401, 403, other read failures are not empty states", () => {
    expect(loadFailureText("RFQs", { status: 401, message: "UNAUTHENTICATED" })).toMatch(/session has ended/);
    expect(loadFailureText("RFQs", { status: 403, message: "VERIFIED_SUPPLIER_CONTEXT_REQUIRED" })).toContain("VERIFIED_SUPPLIER_CONTEXT_REQUIRED");
    expect(loadFailureText("responses", { status: 403, message: "x" })).toMatch(/RFQs above are not affected/);
    expect(loadFailureText("RFQs", { status: 500, message: "" })).toMatch(/does not mean there are none/);
  });
  it("maps known submit codes and keeps a safe fallback and an uncertain network message", () => {
    expect(submitFailureText({ status: 409, message: "RFQ_RESPONSE_WINDOW_CLOSED" })).toMatch(/window.*closed/i);
    expect(submitFailureText({ status: 409, message: "RESOLVED_PRODUCT_EVIDENCE_REQUIRED" })).toMatch(/evidence/);
    for (const code of ["TAX_ID_VERIFICATION_REQUIRED", "SUPPLIER_TAX_ID_VERIFICATION_REQUIRED", "HOTEL_TAX_ID_VERIFICATION_REQUIRED"]) expect(submitFailureText({ status: 403, message: code })).toMatch(/tax verification is still pending/i);
    expect(submitFailureText({ status: 418, message: "SOMETHING_NEW" })).toContain("SOMETHING_NEW");
    expect(submitFailureText({ message: "" })).toMatch(/cannot tell whether/);
  });
  it("loads RFQs and quotes independently and reloads after a failed submit", () => {
    expect(source).toContain("Promise.allSettled");
    expect(source).not.toMatch(/Promise\.all\(/);
    expect(source).toMatch(/const load = useCallback\(async \(\) => \{ setLoading\(true\); setRfqFail\(null\)/);
    expect(source).toMatch(/submitFailureText\(failureOf\(cause\)\)\); await load\(\)/);
  });

  it("uses neutral account wording and the open-RFQ metric label on every supplier surface", () => {
    const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");
    const pages = [source, read("app/(app)/suppliers/page.tsx"), read("app/(app)/dashboard/page.tsx"), read("components/dashboards/supplier/supplier-dashboard.tsx")].join("\n");
    expect(pages).not.toMatch(/verified Vendor account/);
    expect(pages).toContain("No RFQs are assigned to this account.");
    expect(pages).toContain('RFQs awaiting your response');
    expect(pages).toContain('Orders awaiting your action');
  });
});
