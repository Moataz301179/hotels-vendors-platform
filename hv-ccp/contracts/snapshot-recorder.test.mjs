import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";

import { adaptHvToCcp, HV_CCP_ADAPTER_SAMPLE_LABEL } from "./hv_ccp_adapter.ts";
import { recordApprovedRunInput, sha256Records, CCP_RUN_INPUT_APPROVED_KIND } from "./snapshot_recorder.ts";

function routeSnapshotShapeCheck(changes) {
  // Plain replication of route's zod expectations:
  // kind literal 'CCP_RUN_INPUT_APPROVED', sample boolean, records array of record(string,unknown) min 1.
  const errors = [];
  if (!changes || typeof changes !== "object" || Array.isArray(changes)) errors.push("changes not object");
  if (changes?.kind !== "CCP_RUN_INPUT_APPROVED") errors.push("kind");
  if (typeof changes?.sample !== "boolean") errors.push("sample");
  if (!Array.isArray(changes?.records) || changes.records.length < 1) errors.push("records min 1");
  else {
    for (const r of changes.records) {
      if (!r || typeof r !== "object" || Array.isArray(r)) { errors.push("record not object"); break; }
      for (const k of Object.keys(r)) if (typeof k !== "string") { errors.push("record key"); break; }
    }
  }
  return { ok: errors.length === 0, errors };
}

function baseInput() {
  return {
    label: HV_CCP_ADAPTER_SAMPLE_LABEL,
    horizon: { horizonId: "H-SNAP-1", periods: 4, periodDays: 7, startDate: "2026-12-01T00:00:00Z", observedAt: "2026-12-01T00:00:00Z" },
    hotel: { hotelId: "HTL-SNAP", zone: "Z1", cluster: "CAIRO_5S", hotelTier: "CORE", costOfCapitalBps: 2200, facilityStatus: "NONE", facilityLimitEgp: "0.00", observedAt: "2026-12-01T00:00:00Z" },
    skus: [{ sku: "SKU-SNAP-1", category: "FNB", baseUnit: "kg", nameEn: "Sample Tomatoes", observedAt: "2026-12-01T00:00:00Z" }],
    suppliers: [{ supplierId: "SUP-SNAP-1", capacityPerPeriod: 500, minOrderValueEgp: "0.00", deliveryFeeEgp: "150.00", observedAt: "2026-12-01T00:00:00Z" }],
    approvals: [{ hotelId: "HTL-SNAP", supplierId: "SUP-SNAP-1", status: "APPROVED", observedAt: "2026-12-01T00:00:00Z" }],
    inventories: [{ hotelId: "HTL-SNAP", sku: "SKU-SNAP-1", openingQty: 0, parMin: 0, storageMax: 10000, observedAt: "2026-12-01T00:00:00Z" }],
    budgets: [{ hotelId: "HTL-SNAP", category: "FNB", capEgp: "100000.00", observedAt: "2026-12-01T00:00:00Z" }],
    demands: [{ recordKind: "demand", hotelId: "HTL-SNAP", sku: "SKU-SNAP-1", period: 1, qty: 100, source: "REQUEST", observedAt: "2026-12-01T00:00:00Z", sample: true }],
    quotes: [{
      recordKind: "quote", quoteId: "Q-SNAP-1", rfqId: "RFQ-SNAP-1", supplierId: "SUP-SNAP-1", sku: "SKU-SNAP-1", brand: "SampleBrand",
      unitPriceEgp: "18.20", creditPriceEgp: "18.20", cashPriceEgp: "16.40", quantity: 200, leadTimeDays: 2, deliveryFeeEgp: "150.00", taxAmountEgp: "0.00",
      validUntil: "2026-12-20T00:00:00Z", paymentTerms: "NET_60", currency: "EGP", taxBasis: "EXCLUSIVE", feeIncidence: "BUYER", moq: 1,
      supplierConfirmedConversion: true, observedAt: "2026-12-01T00:00:00Z", sample: true,
    }],
  };
}

function fakeClient() {
  const calls = [];
  return {
    calls,
    auditLog: {
      async create(args) {
        calls.push(args);
        return { id: "audit-snap-1", tenantId: args.data.tenantId, actorId: args.data.actorId, changes: args.data.changes };
      },
    },
  };
}

test("clean adapter output records a snapshot whose changes parse against route expectations", async () => {
  const adapted = adaptHvToCcp(baseInput());
  assert.equal(adapted.blockers.length, 0);
  const client = fakeClient();
  const res = await recordApprovedRunInput({
    tenantId: "tenant-1",
    actorId: "user-approver-1",
    approverName: "Named Approver",
    adapterOutput: adapted,
    sample: true,
    client,
    now: () => new Date("2026-12-03T04:00:00.000Z"),
  });
  assert.equal(res.ok, true);
  assert.equal(res.id, "audit-snap-1");
  assert.equal(client.calls.length, 1);
  const written = client.calls[0].data;
  assert.equal(written.tenantId, "tenant-1");
  assert.equal(written.actorId, "user-approver-1");
  assert.equal(written.changes.kind, CCP_RUN_INPUT_APPROVED_KIND);
  assert.equal(written.changes.sample, true);
  assert.equal(written.changes.approvedByName, "Named Approver");
  assert.equal(written.changes.approvedAt, "2026-12-03T04:00:00.000Z");
  const shape = routeSnapshotShapeCheck(written.changes);
  assert.deepEqual(shape, { ok: true, errors: [] });
  // Route also requires snapshot.actorId set - recorder writes it.
  assert.ok(typeof written.actorId === "string" && written.actorId.length > 0);
});

test("output containing a blocker is refused, nothing written", async () => {
  const input = baseInput();
  delete input.quotes[0].taxAmountEgp;
  const adapted = adaptHvToCcp(input);
  assert.ok(adapted.blockers.length > 0);
  const client = fakeClient();
  const res = await recordApprovedRunInput({
    tenantId: "tenant-1",
    actorId: "user-approver-1",
    approverName: "Named Approver",
    adapterOutput: adapted,
    sample: true,
    client,
  });
  assert.equal(res.ok, false);
  assert.match(res.error, /BLOCK/i);
  assert.equal(client.calls.length, 0);
});

test("blank approverName or actorId is refused, nothing written", async () => {
  const adapted = adaptHvToCcp(baseInput());
  for (const bad of [
    { actorId: "", approverName: "Name" },
    { actorId: "  ", approverName: "Name" },
    { actorId: "user-1", approverName: "" },
    { actorId: "user-1", approverName: "   " },
  ]) {
    const client = fakeClient();
    const res = await recordApprovedRunInput({
      tenantId: "tenant-1",
      actorId: bad.actorId,
      approverName: bad.approverName,
      adapterOutput: adapted,
      sample: true,
      client,
    });
    assert.equal(res.ok, false, JSON.stringify(bad));
    assert.equal(client.calls.length, 0, JSON.stringify(bad));
  }
});

test("written entry carries the sha256 of the exact records", async () => {
  const adapted = adaptHvToCcp(baseInput());
  const client = fakeClient();
  const res = await recordApprovedRunInput({
    tenantId: "tenant-1",
    actorId: "user-approver-1",
    approverName: "Named Approver",
    adapterOutput: adapted,
    sample: true,
    client,
  });
  assert.equal(res.ok, true);
  const expected = createHash("sha256").update(JSON.stringify(adapted.records), "utf8").digest("hex");
  assert.equal(res.changes.inputSha256, expected);
  assert.equal(client.calls[0].data.changes.inputSha256, expected);
  assert.equal(sha256Records(adapted.records), expected);
});

test("records selected profile and defaults to hv_plan_v2 for backward compatibility", async () => {
  const adapted = adaptHvToCcp(baseInput());
  const client = fakeClient();
  const res = await recordApprovedRunInput({
    tenantId: "tenant-1", actorId: "user-approver-1", approverName: "Named Approver",
    adapterOutput: adapted, sample: true, client, profile: "hv_plan_v3",
  });
  assert.equal(res.ok, true);
  assert.equal(res.changes.profile, "hv_plan_v3");

  const client2 = fakeClient();
  const res2 = await recordApprovedRunInput({
    tenantId: "tenant-1", actorId: "user-approver-1", approverName: "Named Approver",
    adapterOutput: adapted, sample: true, client: client2,
  });
  assert.equal(res2.ok, true);
  assert.equal(res2.changes.profile, "hv_plan_v2");
});
