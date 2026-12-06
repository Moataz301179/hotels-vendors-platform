import { describe, expect, it } from "vitest";

import { STATUS_LABEL, STATUS_STEP } from "@/components/v2/workflow-chain";

// Every state the order status column can render. Several states share a chain
// step, so the label beside the chain is what the reader takes as the status.
const ORDER_STATUSES = [
  "DRAFT",
  "PENDING_APPROVAL",
  "APPROVED",
  "SUPPLIER_ACCEPTED",
  "CONFIRMED",
  "IN_TRANSIT",
  "PARTIALLY_DELIVERED",
  "DELIVERED",
] as const;

describe("order status column", () => {
  it("names every state it can render", () => {
    for (const status of ORDER_STATUSES) {
      expect(STATUS_LABEL[status], `no label for ${status}`).toBeTruthy();
      expect(STATUS_STEP[status], `no chain step for ${status}`).toBeTypeOf("number");
    }
  });

  it("never labels an approved order as supplier accepted", () => {
    expect(STATUS_LABEL.APPROVED).toBe("Approved");
    expect(STATUS_LABEL.SUPPLIER_ACCEPTED).toBe("Supplier accepted");
    expect(STATUS_LABEL.APPROVED).not.toBe(STATUS_LABEL.SUPPLIER_ACCEPTED);
  });

  it("gives each state its own label", () => {
    const labels = ORDER_STATUSES.map((status) => STATUS_LABEL[status]);
    expect(new Set(labels).size).toBe(labels.length);
  });
});
