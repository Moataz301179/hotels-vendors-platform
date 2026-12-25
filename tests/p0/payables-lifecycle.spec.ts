import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  invoiceFindFirst: vi.fn(),
  payableFindUnique: vi.fn(),
  payableFindFirst: vi.fn(),
  payableFindMany: vi.fn(),
  payableCount: vi.fn(),
  payableAggregate: vi.fn(),
  payableCreate: vi.fn(),
  payableUpdate: vi.fn(),
  orderFindFirst: vi.fn(),
  grnFindMany: vi.fn(),
  paymentFindMany: vi.fn(),
  creditNoteFindMany: vi.fn(),
  audit: vi.fn(),
  getActor: vi.fn(),
}));

vi.mock("@/lib/prisma", () => {
  const tx = { payable: { create: m.payableCreate, update: m.payableUpdate } };
  return {
    prisma: {
      invoice: { findFirst: m.invoiceFindFirst },
      payable: { findUnique: m.payableFindUnique, findFirst: m.payableFindFirst, findMany: m.payableFindMany, count: m.payableCount, aggregate: m.payableAggregate, create: m.payableCreate, update: m.payableUpdate },
      order: { findFirst: m.orderFindFirst },
      goodsReceiptNote: { findMany: m.grnFindMany },
      payment: { findMany: m.paymentFindMany },
      creditNote: { findMany: m.creditNoteFindMany },
      $transaction: async (fn: (tx: typeof tx) => Promise<unknown>) => fn(tx),
    },
  };
});
vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: m.audit }));
vi.mock("@/lib/v2-auth", () => ({ getActor: m.getActor }));

import {
  approvePayable,
  classifyInvoiceMatch,
  computeAcceptedGrnValue,
  createPayableForInvoice,
  derivePayablePaymentState,
  reconcilePayable,
  revalidatePayable,
} from "@/lib/accounting/payables";
import { GET as listPayablesRoute, POST as createRoute } from "@/app/api/v2/payables/route";
import { PATCH as actionRoute } from "@/app/api/v2/payables/[payableId]/route";

const invoice = {
  id: "inv-1", orderId: "o-1", hotelId: "h-1", supplierId: "sup-1", currency: "EGP",
  subtotal: 500, vatAmount: 70, total: 570, dueDate: new Date("2027-01-20"), status: "DRAFT",
};
const order = { id: "o-1", items: [{ id: "oi-1", creditPrice: 100, unitPrice: 90 }, { id: "oi-2", creditPrice: 50, unitPrice: 45 }] };
const basePayable = {
  id: "pay-1", tenantId: "tenant-a", hotelId: "h-1", supplierId: "sup-1", orderId: "o-1", invoiceId: "inv-1",
  currency: "EGP", invoiceSubtotal: 500, invoiceTax: 70, invoiceTotal: 570, acceptedGrnValue: 500,
  approvedAmount: null, creditNoteAmount: 0, paidAmount: 0, status: "PENDING_APPROVAL", validationStatus: "MATCHED",
  discrepancyReason: null, approvedById: null, approvedAt: null, dueDate: null, deletedAt: null,
};

beforeEach(() => {
  vi.resetAllMocks();
  m.audit.mockResolvedValue("audit-1");
});

describe("payables pure rules", () => {
  it("values accepted receipts from accepted quantities × agreed unit price", () => {
    expect(computeAcceptedGrnValue([{ acceptedQuantity: 3, unitPrice: 100 }, { acceptedQuantity: 4, unitPrice: 50 }])).toBe(500);
    expect(computeAcceptedGrnValue([{ acceptedQuantity: 0, unitPrice: 100 }])).toBe(0);
  });

  it("matches invoice subtotal against accepted receipts and holds discrepancies", () => {
    expect(classifyInvoiceMatch({ invoiceSubtotal: 500, acceptedGrnValue: 500, receiptLineCount: 1 })).toEqual({ matched: true, difference: 0, reason: null });
    const mismatch = classifyInvoiceMatch({ invoiceSubtotal: 620, acceptedGrnValue: 500, receiptLineCount: 1 });
    expect(mismatch.matched).toBe(false);
    expect(mismatch.difference).toBe(120);
    const none = classifyInvoiceMatch({ invoiceSubtotal: 500, acceptedGrnValue: null, receiptLineCount: 0 });
    expect(none).toMatchObject({ matched: false, difference: null });
    expect(none.matched || (none as { reason: string }).reason).toMatch(/No accepted goods receipt/);
  });

  it("derives settlement only from confirmed payments plus issued credit notes", () => {
    expect(derivePayablePaymentState({ approvedAmount: 570, confirmedPaidAmount: 0, creditNoteAmount: 0 })).toMatchObject({ status: "APPROVED", remaining: 570 });
    expect(derivePayablePaymentState({ approvedAmount: 570, confirmedPaidAmount: 200, creditNoteAmount: 0 })).toMatchObject({ status: "PARTIALLY_PAID", remaining: 370 });
    expect(derivePayablePaymentState({ approvedAmount: 570, confirmedPaidAmount: 500, creditNoteAmount: 70 })).toMatchObject({ status: "PAID", remaining: 0 });
  });

  it("includes the locked order delivery cost in the invoice billing basis", () => {
    expect(classifyInvoiceMatch({ invoiceSubtotal: 520, acceptedGrnValue: 500, receiptLineCount: 1, shippingCost: 20 })).toEqual({ matched: true, difference: 0, reason: null });
    const mismatch = classifyInvoiceMatch({ invoiceSubtotal: 530, acceptedGrnValue: 500, receiptLineCount: 1, shippingCost: 20 });
    expect(mismatch.matched).toBe(false);
    expect(mismatch).toMatchObject({ difference: 10, reason: expect.stringMatching(/plus delivery 20\.00/) });
  });
});

describe("payable creation & validation", () => {
  beforeEach(() => {
    m.invoiceFindFirst.mockResolvedValue(invoice);
    m.payableFindUnique.mockResolvedValue(null);
    m.orderFindFirst.mockResolvedValue(order);
    m.grnFindMany.mockResolvedValue([{ id: "grn-1", status: "ACCEPTED", lineItems: [{ orderItemId: "oi-1", acceptedQuantity: 5 }] }]);
    m.payableCreate.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ ...basePayable, ...data, id: "pay-new" }));
  });

  it("creates a PENDING_APPROVAL payable when the invoice matches accepted GRNs (and audits)", async () => {
    const result = await createPayableForInvoice({ tenantId: "tenant-a", invoiceId: "inv-1", actorId: "u1", actorRole: "HOTEL" });
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("expected ok");
    expect(result.payable).toMatchObject({ status: "PENDING_APPROVAL", validationStatus: "MATCHED", acceptedGrnValue: 500, invoiceTotal: 570 });
    expect(m.payableCreate.mock.calls[0][0].data).toMatchObject({ tenantId: "tenant-a", hotelId: "h-1", invoiceId: "inv-1", status: "PENDING_APPROVAL", discrepancyReason: null });
    expect(m.audit.mock.calls[0][0]).toMatchObject({ entityName: "INVOICE", entityId: "inv-1", actionType: "STATUS_CHANGED", changes: expect.objectContaining({ kind: "PAYABLE_CREATED", validationStatus: "MATCHED" }) });
    expect(m.invoiceFindFirst.mock.calls[0][0].where).toMatchObject({ id: "inv-1", tenantId: "tenant-a", deletedAt: null });
  });

  it("holds a payable ON_HOLD with a discrepancy reason when the invoice exceeds accepted receipts", async () => {
    m.invoiceFindFirst.mockResolvedValue({ ...invoice, subtotal: 620, total: 690 });
    const result = await createPayableForInvoice({ tenantId: "tenant-a", invoiceId: "inv-1", actorId: "u1", actorRole: "HOTEL" });
    if (!result.ok) throw new Error("expected ok");
    expect(result.payable).toMatchObject({ status: "ON_HOLD", validationStatus: "DISCREPANCY", discrepancyReason: expect.stringMatching(/differs from accepted GRN value/) });
  });

  it("holds ON_HOLD when there is no accepted GRN", async () => {
    m.grnFindMany.mockResolvedValue([]);
    const result = await createPayableForInvoice({ tenantId: "tenant-a", invoiceId: "inv-1", actorId: "u1", actorRole: "HOTEL" });
    if (!result.ok) throw new Error("expected ok");
    expect(result.payable).toMatchObject({ status: "ON_HOLD", acceptedGrnValue: null, validationStatus: "DISCREPANCY" });
  });

  it("matches a full receipt invoice whose subtotal includes locked delivery", async () => {
    m.invoiceFindFirst.mockResolvedValue({ ...invoice, subtotal: 520, total: 590 });
    m.orderFindFirst.mockResolvedValue({ ...order, shippingCost: 20, items: [{ id: "oi-1", creditPrice: 100, unitPrice: 90 }] });
    m.grnFindMany.mockResolvedValue([{ id: "grn-1", status: "ACCEPTED", lineItems: [{ orderItemId: "oi-1", acceptedQuantity: 5 }] }]);
    const result = await createPayableForInvoice({ tenantId: "tenant-a", invoiceId: "inv-1", actorId: "u1", actorRole: "HOTEL" });
    if (!result.ok) throw new Error("expected ok");
    expect(result.payable).toMatchObject({ status: "PENDING_APPROVAL", validationStatus: "MATCHED", acceptedGrnValue: 500, discrepancyReason: null });
  });

  it("holds ON_HOLD when the invoice exceeds accepted receipts plus delivery", async () => {
    m.invoiceFindFirst.mockResolvedValue({ ...invoice, subtotal: 530, total: 600 });
    m.orderFindFirst.mockResolvedValue({ ...order, shippingCost: 20, items: [{ id: "oi-1", creditPrice: 100, unitPrice: 90 }] });
    m.grnFindMany.mockResolvedValue([{ id: "grn-1", status: "ACCEPTED", lineItems: [{ orderItemId: "oi-1", acceptedQuantity: 5 }] }]);
    const result = await createPayableForInvoice({ tenantId: "tenant-a", invoiceId: "inv-1", actorId: "u1", actorRole: "HOTEL" });
    if (!result.ok) throw new Error("expected ok");
    expect(result.payable).toMatchObject({ status: "ON_HOLD", validationStatus: "DISCREPANCY", discrepancyReason: expect.stringMatching(/plus delivery 20\.00 by 10\.00/) });
  });

  it("is idempotent per invoice (returns existing payable, creates no duplicate)", async () => {
    m.payableFindUnique.mockResolvedValue({ ...basePayable });
    const result = await createPayableForInvoice({ tenantId: "tenant-a", invoiceId: "inv-1", actorId: "u1", actorRole: "HOTEL" });
    if (!result.ok) throw new Error("expected ok");
    expect(result.idempotent).toBe(true);
    expect(m.payableCreate).not.toHaveBeenCalled();
  });

  it("does not find an invoice from another tenant", async () => {
    m.invoiceFindFirst.mockResolvedValue(null);
    const result = await createPayableForInvoice({ tenantId: "tenant-b", invoiceId: "inv-1", actorId: "u1", actorRole: "HOTEL" });
    expect(result).toMatchObject({ ok: false, status: 404, error: "INVOICE_NOT_FOUND" });
  });
});

describe("payable approval & reconciliation", () => {
  beforeEach(() => {
    m.payableFindFirst.mockResolvedValue({ ...basePayable });
    m.payableUpdate.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ ...basePayable, ...data }));
  });

  it("approves a PENDING_APPROVAL payable and records the approver and amount", async () => {
    const result = await approvePayable({ payableId: "pay-1", tenantId: "tenant-a", actorId: "fin-1", actorRole: "HOTEL", note: "GRN verified" });
    if (!result.ok) throw new Error("expected ok");
    expect(result.payable).toMatchObject({ status: "APPROVED", approvedAmount: 570, approvedById: "fin-1", approvalNote: "GRN verified" });
    expect(m.audit.mock.calls[0][0]).toMatchObject({ actionType: "APPROVED", changes: expect.objectContaining({ kind: "PAYABLE_APPROVED", approvedAmount: 570 }) });
  });

  it("refuses to approve an ON_HOLD discrepancy payable", async () => {
    m.payableFindFirst.mockResolvedValue({ ...basePayable, status: "ON_HOLD", validationStatus: "DISCREPANCY" });
    const result = await approvePayable({ payableId: "pay-1", tenantId: "tenant-a", actorId: "fin-1", actorRole: "HOTEL" });
    expect(result).toMatchObject({ ok: false, status: 409, error: "PAYABLE_NOT_APPROVABLE" });
    expect(m.payableUpdate).not.toHaveBeenCalled();
  });

  it("treats repeated approval as idempotent", async () => {
    m.payableFindFirst.mockResolvedValue({ ...basePayable, status: "APPROVED", approvedAmount: 570 });
    const result = await approvePayable({ payableId: "pay-1", tenantId: "tenant-a", actorId: "fin-1", actorRole: "HOTEL" });
    if (!result.ok) throw new Error("expected ok");
    expect(result.idempotent).toBe(true);
    expect(m.payableUpdate).not.toHaveBeenCalled();
  });

  it("reconciles only confirmed PAID payments (with paidAt) and credit notes to PARTIALLY_PAID/PAID", async () => {
    m.payableFindFirst.mockResolvedValue({ ...basePayable, status: "APPROVED", approvedAmount: 570 });
    m.paymentFindMany.mockResolvedValue([{ id: "p-1", amount: 200, paidAt: new Date(), referenceCode: "BANK-1" }]);
    m.creditNoteFindMany.mockResolvedValue([]);
    let result = await reconcilePayable({ payableId: "pay-1", tenantId: "tenant-a", actorId: "fin-1", actorRole: "HOTEL" });
    if (!result.ok) throw new Error("expected ok");
    expect(result.payable).toMatchObject({ status: "PARTIALLY_PAID", paidAmount: 200, creditNoteAmount: 0 });
    expect(result.reconciliation).toMatchObject({ confirmedPaidAmount: 200, remaining: 370 });
    expect(m.paymentFindMany.mock.calls[0][0].where).toMatchObject({ invoiceId: "inv-1", tenantId: "tenant-a", status: "PAID", paidAt: { not: null } });

    m.paymentFindMany.mockResolvedValue([{ id: "p-1", amount: 500, paidAt: new Date(), referenceCode: "BANK-1" }]);
    m.creditNoteFindMany.mockResolvedValue([{ id: "cn-1", amount: 70, status: "ISSUED" }]);
    result = await reconcilePayable({ payableId: "pay-1", tenantId: "tenant-a", actorId: "fin-1", actorRole: "HOTEL" });
    if (!result.ok) throw new Error("expected ok");
    expect(result.payable).toMatchObject({ status: "PAID", paidAmount: 500, creditNoteAmount: 70 });
    expect(result.reconciliation?.remaining).toBe(0);
  });

  it("does not mark an unapproved payable settled", async () => {
    m.paymentFindMany.mockResolvedValue([]);
    m.creditNoteFindMany.mockResolvedValue([]);
    const result = await reconcilePayable({ payableId: "pay-1", tenantId: "tenant-a", actorId: "fin-1", actorRole: "HOTEL" });
    if (!result.ok) throw new Error("expected ok");
    expect(m.payableUpdate).not.toHaveBeenCalled();
    expect(result.reconciliation?.evidence.join(" ")).toMatch(/not approved yet/);
  });
});

describe("payable discrepancy revalidation", () => {
  beforeEach(() => {
    m.audit.mockResolvedValue("audit-1");
    m.payableFindFirst.mockResolvedValue({ ...basePayable, status: "ON_HOLD", validationStatus: "DISCREPANCY", discrepancyReason: "Old discrepancy", acceptedGrnValue: 500 });
    m.invoiceFindFirst.mockResolvedValue({ id: "inv-1", subtotal: 500 });
    m.orderFindFirst.mockResolvedValue({ id: "o-1", shippingCost: 0, items: [{ id: "oi-1", creditPrice: 100, unitPrice: 90 }, { id: "oi-2", creditPrice: 50, unitPrice: 45 }] });
    m.grnFindMany.mockResolvedValue([{ id: "grn-1", status: "ACCEPTED", lineItems: [{ orderItemId: "oi-1", acceptedQuantity: 5 }] }]);
    m.payableUpdate.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ ...basePayable, ...data }));
  });

  it("moves an ON_HOLD payable to PENDING_APPROVAL when current receipts now match the invoice", async () => {
    const result = await revalidatePayable({ payableId: "pay-1", tenantId: "tenant-a", actorId: "fin-1", actorRole: "HOTEL" });
    if (!result.ok) throw new Error("expected ok");
    expect(result.payable).toMatchObject({ status: "PENDING_APPROVAL", validationStatus: "MATCHED", discrepancyReason: null, acceptedGrnValue: 500 });
    expect(result.idempotent).toBe(false);
    expect(m.audit.mock.calls[0][0]).toMatchObject({ actionType: "STATUS_CHANGED", changes: expect.objectContaining({ kind: "PAYABLE_REVALIDATED", toStatus: "PENDING_APPROVAL", toValidation: "MATCHED" }) });
  });

  it("keeps a still-mismatched payable ON_HOLD with the refreshed reason", async () => {
    m.invoiceFindFirst.mockResolvedValue({ id: "inv-1", subtotal: 620 });
    const result = await revalidatePayable({ payableId: "pay-1", tenantId: "tenant-a", actorId: "fin-1", actorRole: "HOTEL" });
    if (!result.ok) throw new Error("expected ok");
    expect(result.payable).toMatchObject({ status: "ON_HOLD", validationStatus: "DISCREPANCY", discrepancyReason: "Invoice subtotal 620.00 differs from accepted GRN value 500.00 by 120.00." });
    expect(m.audit.mock.calls[0][0].changes).toMatchObject({ kind: "PAYABLE_REVALIDATED", toStatus: "ON_HOLD", toValidation: "DISCREPANCY" });
  });

  it("refuses to revalidate a payable already approved or settled", async () => {
    m.payableFindFirst.mockResolvedValue({ ...basePayable, status: "APPROVED" });
    const result = await revalidatePayable({ payableId: "pay-1", tenantId: "tenant-a", actorId: "fin-1", actorRole: "HOTEL" });
    expect(result).toMatchObject({ ok: false, status: 409, error: "PAYABLE_NOT_REVALIDATABLE" });
    expect(m.payableUpdate).not.toHaveBeenCalled();
  });
});

describe("payables API routes — auth, scope and actions", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.audit.mockResolvedValue("audit-1");
  });

  it("rejects unauthenticated/supplier/unauthorized roles and scopes HOTEL payables to its property", async () => {
    m.getActor.mockResolvedValue(null);
    expect((await listPayablesRoute(new Request("http://x/api/v2/payables"))).status).toBe(401);
    m.getActor.mockResolvedValue({ id: "u1", tenantId: "tenant-a", platformRole: "SUPPLIER", role: "OWNER", hotelId: null });
    expect((await listPayablesRoute(new Request("http://x/api/v2/payables"))).status).toBe(403);
    m.getActor.mockResolvedValue({ id: "u1", tenantId: "tenant-a", platformRole: "HOTEL", role: "GM", hotelId: "h-1" });
    m.payableFindMany.mockResolvedValue([]);
    m.payableCount.mockResolvedValue(0);
    m.payableAggregate.mockResolvedValue({ _sum: { invoiceTotal: 0, paidAmount: 0, creditNoteAmount: 0 } });
    const res = await listPayablesRoute(new Request("http://x/api/v2/payables?status=APPROVED"));
    expect(res.status).toBe(200);
    expect(m.payableFindMany.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-a", hotelId: "h-1", status: "APPROVED", deletedAt: null });
    const body = await res.json();
    expect(body).toMatchObject({ total: 0, take: 50, skip: 0 });
    expect(Array.isArray(body.payables)).toBe(true);
  });

  it("validates invoiceId and returns 403 on approve by a non-approver", async () => {
    m.getActor.mockResolvedValue({ id: "u1", tenantId: "tenant-a", platformRole: "HOTEL", role: "GM", hotelId: "h-1" });
    expect((await createRoute(new Request("http://x/api/v2/payables", { method: "POST", body: JSON.stringify({}) }))).status).toBe(400);
    const res = await actionRoute(new Request("http://x/api/v2/payables/pay-1", { method: "PATCH", body: JSON.stringify({ action: "APPROVE" }) }), { params: Promise.resolve({ payableId: "pay-1" }) });
    expect(res.status).toBe(403);
  });

  it("allows a FINANCIAL_CONTROLLER to approve their property's payable", async () => {
    m.getActor.mockResolvedValue({ id: "fin-1", tenantId: "tenant-a", platformRole: "HOTEL", role: "FINANCIAL_CONTROLLER", hotelId: "h-1" });
    m.payableFindFirst.mockResolvedValue({ ...basePayable });
    m.payableUpdate.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ ...basePayable, ...data }));
    const res = await actionRoute(new Request("http://x/api/v2/payables/pay-1", { method: "PATCH", body: JSON.stringify({ action: "APPROVE" }) }), { params: Promise.resolve({ payableId: "pay-1" }) });
    expect(res.status).toBe(200);
    expect((await res.json()).payable.status).toBe("APPROVED");
  });

  it("allows a read role to revalidate a held payable but refuses suppliers", async () => {
    m.getActor.mockResolvedValue({ id: "u1", tenantId: "tenant-a", platformRole: "SUPPLIER", role: "OWNER" });
    expect((await actionRoute(new Request("http://x/api/v2/payables/pay-1", { method: "PATCH", body: JSON.stringify({ action: "REVALIDATE" }) }), { params: Promise.resolve({ payableId: "pay-1" }) })).status).toBe(403);
    m.getActor.mockResolvedValue({ id: "fin-1", tenantId: "tenant-a", platformRole: "HOTEL", role: "FINANCIAL_CONTROLLER", hotelId: "h-1" });
    m.payableFindFirst.mockResolvedValue({ ...basePayable, status: "ON_HOLD", validationStatus: "DISCREPANCY", acceptedGrnValue: 500, discrepancyReason: "old mismatch" });
    m.invoiceFindFirst.mockResolvedValue({ id: "inv-1", subtotal: 500 });
    m.orderFindFirst.mockResolvedValue({ id: "o-1", shippingCost: 0, items: [{ id: "oi-1", creditPrice: 100, unitPrice: 90 }, { id: "oi-2", creditPrice: 50, unitPrice: 45 }] });
    m.grnFindMany.mockResolvedValue([{ id: "grn-1", status: "ACCEPTED", lineItems: [{ orderItemId: "oi-1", acceptedQuantity: 5 }] }]);
    m.payableUpdate.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ ...basePayable, ...data }));
    const res = await actionRoute(new Request("http://x/api/v2/payables/pay-1", { method: "PATCH", body: JSON.stringify({ action: "REVALIDATE" }) }), { params: Promise.resolve({ payableId: "pay-1" }) });
    expect(res.status).toBe(200);
    expect((await res.json()).payable).toMatchObject({ status: "PENDING_APPROVAL", validationStatus: "MATCHED" });
  });
});
