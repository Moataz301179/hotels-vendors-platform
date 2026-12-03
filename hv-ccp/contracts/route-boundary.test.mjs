import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('hotel route uses CCP exclusively and accepts only a scoped stored input reference', () => {
  const route = readFileSync(new URL('../../app/api/v2/hotel/solver/route.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(route, /allocateWithMLP|reliability:\s*0\.8|leadTimeDays\s*\|\|/);
  assert.match(route, /await requestCcpDecision\(input.data.records, credentials\)/);
  assert.match(route, /id: body.data.inputSnapshotId, tenantId: actor.tenantId/);
  assert.match(route, /CCP_RUN_INPUT_APPROVED/);
});
