import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { requestCcpDecision } from './nextjs_ccp_bridge.ts';

test('transport preserves engine fixture records and documented API contract', async () => {
  const records = (await readFile(new URL('../grok-solver-package/hv-ccp-65f4e1e/engine-src/fixtures/infeasible.jsonl', import.meta.url), 'utf8')).trim().split('\n').map(JSON.parse);
  const result = await requestCcpDecision(records, {engineUrl:'http://127.0.0.1:8765', apiKey:'sample-key'}, async (url, init) => {
    assert.equal(String(url), 'http://127.0.0.1:8765/v1/decisions');
    assert.equal(init.method, 'POST');
    assert.equal(init.headers['X-API-Key'], 'sample-key');
    assert.deepEqual(JSON.parse(init.body), {profile_id:'hv_plan_v2', records, mode:'auto'});
    assert.equal(init.redirect, 'error');
    return Response.json({sample:true});
  });
  assert.deepEqual(result, {sample:true});
});

test('transport rejects upstream failure without leaking private response', async () => {
  await assert.rejects(requestCcpDecision([], {engineUrl:'http://127.0.0.1:8765', apiKey:'sample-key'}, async () => new Response('private supplier', {status:403})), /^Error: CCP_HTTP_403$/);
});

test('invalid config never sends a request', async () => {
  await assert.rejects(requestCcpDecision([], {engineUrl:'https://example.invalid/?key=secret', apiKey:'sample-key'}, async () => {throw Error('must not execute');}), /CCP_INVALID_CONFIG/);
});
