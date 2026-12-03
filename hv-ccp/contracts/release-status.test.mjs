import assert from "node:assert/strict";
import test from "node:test";
import { authorizeExport, summaryHash } from "./nextjs_ccp_bridge.ts";

test("a feasible plan above the quality threshold cannot be exported even after human approval", () => {
  const lines = ["Sample hotel", "Sample award", "Sample cash projection"];
  const now = new Date().toISOString();
  const approval = {approvedBy:"sample-user", approvedAt:now, summaryShownAt:now,
    summarySha256:summaryHash(lines), solverRunId:"sample-run"};
  const claims = {sub:"sample-user",orgId:"sample-org",hotelId:"sample-hotel",exp:Date.now()/1000+60};
  for (const status of ["GAP_EXCEEDS_TOLERANCE", "BLOCKED", null, "FEASIBLE_CERTIFIED"]) {
    const result = authorizeExport(claims,{lines,certificate_verdict:"PASS",status},approval,"sample-run",true);
    assert.equal(result.ok,status === "FEASIBLE_CERTIFIED");
  }
});
