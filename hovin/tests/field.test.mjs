import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { schema, queue, receipt, approve, quantity } from "../src/field.mjs";
function setup(send) {
  const sql = new DatabaseSync(":memory:");
  sql.exec(schema);
  return queue(
    { getAllAsync: (q) => sql.prepare(q).all(), runAsync: (q, ...v) => sql.prepare(q).run(...v) },
    send,
  );
}
test("lost response is replayed with unchanged command and concurrent drains coalesce", async () => {
  const calls = [];
  const q = setup(async (...args) => {
    calls.push(args);
    if (calls.length === 1) throw Error("offline");
    return { count: { id: "ack" } };
  });
  await q.add("count", "uuid", { clientSubmissionId: "uuid" });
  await q.sync();
  assert.equal((await q.list())[0].state, "queued");
  await Promise.all([q.sync(), q.sync()]);
  assert.deepEqual(calls[0], calls[1]);
  assert.equal(calls.length, 2);
  assert.equal((await q.list())[0].detail, "ack");
});
test("conflicting GRN goes to human review and approvals cannot enter outbox", async () => {
  const q = setup(async () => {
    throw Object.assign(Error("ORDER_NOT_RECEIVABLE"), { status: 409 });
  });
  await q.add("receipt", "test", {});
  await q.sync();
  assert.equal((await q.list())[0].state, "review");
  await assert.rejects(q.add("approve", "test2", {}));
});
test("partial signatures and final approvals mirror server response", async () => {
  assert.equal(
    await approve(async () => ({ approvalRecorded: true, awaitingApproval: true }), "po"),
    "awaiting",
  );
  assert.equal(await approve(async () => ({ updated: true }), "po"), "approved");
  await assert.rejects(approve(async () => ({}), "po"));
});
test("receipt captures actual quantities, validates each line and supports Arabic digits", () => {
  const order = { id: "po", canRecordReceipt: true, items: [{ id: "a", remainingQuantity: 5 }] };
  assert.equal(receipt(order, { a: "٣" }).lines[0].acceptedQuantity, 3);
  for (const a of ["", -1, 6, 0]) assert.throws(() => receipt(order, { a }));
  assert.equal(quantity("٠"), 0);
});
