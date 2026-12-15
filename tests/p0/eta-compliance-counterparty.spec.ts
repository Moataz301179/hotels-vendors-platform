import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const m = vi.hoisted(() => ({
  actor: vi.fn(),
  orders: vi.fn(),
}));

vi.mock("@/lib/v2-auth", () => ({ requireActorRole: m.actor }));
vi.mock("@/components/v2/eta-connect-panel", () => ({ EtaConnectPanel: () => null }));
vi.mock("@/components/v2/regulatory-connection-notice", () => ({ RegulatoryConnectionNotice: () => null }));
vi.mock("@/lib/prisma", () => ({
  prisma: { order: { findMany: m.orders } },
}));

import EtaCompliancePage from "@/app/(app)/eta-compliance/page";

describe("ETA compliance counterparty disclosure", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.actor.mockResolvedValue({ id: "u1", tenantId: "hotel-tenant", supplierId: null, platformRole: "HOTEL", role: "HOTEL_USER" });
    m.orders.mockResolvedValue([
      { id: "o1", orderNumber: "HV-1", status: "CONFIRMED", estimatedDelivery: null, deliveryDate: null, supplier: { name: "Acme Supplies" }, hotel: { name: "Nile Hotel" }, invoices: [] },
      { id: "o2", orderNumber: "HV-2", status: "CONFIRMED", estimatedDelivery: null, deliveryDate: null, supplier: { name: "Beta Foods" }, hotel: { name: "Nile Hotel" }, invoices: [{ id: "inv-1" }] },
    ]);
  });

  it("withholds supplier identity from a hotel buyer until an invoice exists, then shows it", async () => {
    const html = renderToStaticMarkup(await EtaCompliancePage());
    expect(html).toContain("Withheld until invoice"); // o1 has no invoice
    expect(html).not.toContain("Acme Supplies");       // must not leak
    expect(html).toContain("Beta Foods");              // o2 has an invoice
  });

  it("shows the hotel name to a supplier actor (counterparty is the buyer)", async () => {
    m.actor.mockResolvedValue({ id: "s1", tenantId: "supplier-tenant", supplierId: "sup-1", platformRole: "SUPPLIER", role: "SUPPLIER_USER" });
    m.orders.mockResolvedValue([
      { id: "o1", orderNumber: "HV-1", status: "CONFIRMED", estimatedDelivery: null, deliveryDate: null, supplier: { name: "Acme Supplies" }, hotel: { name: "Nile Hotel" }, invoices: [] },
    ]);
    const html = renderToStaticMarkup(await EtaCompliancePage());
    expect(html).toContain("Nile Hotel");
    expect(html).not.toContain("Withheld until invoice");
  });
});
