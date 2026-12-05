import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { queue, schema, receipt } from "../src/field.mjs";
import { validateReceipt } from "../../lib/logistics/grn-acceptance.ts";
import { validatePhysicalCountSubmission } from "../../lib/inventory/physical-counts.ts";
import { orderActions } from "../../lib/v2-order-actions.ts";

test("server transition policy requires an approved order and payment guarantee for supplier confirmation", () => {
  const supplier = {
    platformRole: "SUPPLIER",
    role: "CLERK",
    supplierId: "s",
    tenantId: "supplier",
  };
  const order = {
    status: "PENDING_APPROVAL",
    supplierId: "s",
    tenantId: "hotel",
    paymentGuaranteed: true,
  };
  assert.deepEqual(orderActions(supplier, order), []);
  assert.deepEqual(orderActions(supplier, { ...order, status: "APPROVED" }), ["CONFIRMED"]);
  assert.deepEqual(
    orderActions(supplier, { ...order, status: "APPROVED", paymentGuaranteed: false }),
    [],
  );
});

test("actual GRN validator preserves shortage as partial delivery", () => {
  const item = { id: "line", productId: "p", quantity: 10, remainingQuantity: 8 };
  const submission = receipt({ id: "po", canRecordReceipt: true, items: [item] }, { line: "٥" });
  const result = validateReceipt([item], { line: 2 }, submission.lines);
  assert.equal(result.orderStatus, "PARTIALLY_DELIVERED");
  assert.equal(result.lines[0].acceptedQuantity, 5);
  const damaged = receipt(
    { id: "po", canRecordReceipt: true, items: [item] },
    { line: { received: "4", rejected: "1", reason: "Damaged seal", note: "Four missing" } },
  );
  const checked = validateReceipt([item], { line: 2 }, damaged.lines);
  assert.equal(checked.lines[0].rejectedQuantity, 1);
  assert.equal(checked.lines[0].conditionNotes, "Four missing");
});
test("SQLite restart recovers confirmed observation with original timestamp and key", async () => {
  const dir = mkdtempSync(join(tmpdir(), "hovin-test-")),
    path = join(dir, "field.db");
  let db = new DatabaseSync(path);
  const adapter = {
    runAsync: (sql, ...args) => db.prepare(sql).run(...args),
    getAllAsync: (sql) => db.prepare(sql).all(),
  };
  try {
    db.exec(schema);
    const id = randomUUID(),
      payload = {
        clientSubmissionId: id,
        productId: "p",
        observedQuantity: 7,
        barcode: "001234",
        capturedAt: new Date().toISOString(),
      };
    await queue(adapter, () => {}).add("count", id, payload);
    db.close();
    db = new DatabaseSync(path);
    const restored = queue(adapter, async (path, method, body, key) => {
      assert.equal(path, "/inventory/counts");
      assert.equal(method, "POST");
      assert.equal(key, id);
      assert.deepEqual(body, payload);
      assert.equal(validatePhysicalCountSubmission(body).ok, true);
      return { count: { id: "recorded", status: "PENDING_REVIEW" } };
    });
    await restored.sync();
    assert.equal((await restored.list())[0].detail, "recorded");
  } finally {
    db.close();
    rmSync(dir, { recursive: true });
  }
});
test("request uses existing RFQ path and preserves its idempotency key", async () => {
  const db = new DatabaseSync(":memory:");
  db.exec(schema);
  const q = queue(
    { runAsync: (s, ...v) => db.prepare(s).run(...v), getAllAsync: (s) => db.prepare(s).all() },
    async (path, method, body, key) => {
      assert.equal(path, "/rfq");
      assert.equal(method, "POST");
      assert.equal(key, "stable-request-key");
      assert.equal(body.quantity, 2);
      return { rfq: { id: "rfq1" } };
    },
  );
  await q.add("request", "stable-request-key", { productId: "p", quantity: 2 });
  await q.sync();
  assert.equal((await q.list())[0].detail, "rfq1");
  db.close();
});
