import test from 'node:test';
import assert from 'node:assert/strict';
import {persistApprovedDecision,summaryHash} from './nextjs_ccp_bridge.ts';
const lines=['Sample requirement','Sample award','Sample cash'];
const now=new Date().toISOString();
const claims={sub:'user-1',orgId:'tenant-1',hotelId:'hotel-1',exp:Date.now()/1000+300};
const approval={approvedBy:'user-1',approvedAt:now,summaryShownAt:now,summarySha256:summaryHash(lines),solverRunId:'run-1'};
test('both gates independently prevent persistence',async()=>{
  for(const [certificate_verdict,status] of [['FAIL','OPTIMAL'],['PASS','GAP_EXCEEDS_TOLERANCE'],['PASS',null]]) {
    const r=await persistApprovedDecision(claims,{lines,certificate_verdict,status},approval,'run-1','Sample Human',true,async()=>assert.fail('must not write'));
    assert.equal(r.ok,false);
  }
});
test('named approver and exact shown hash are committed before authorization returns',async()=>{
  let saved;
  const r=await persistApprovedDecision(claims,{lines,certificate_verdict:'PASS',status:'OPTIMAL'},approval,'run-1','Sample Human',true,async record=>{saved=record;});
  assert.equal(r.ok,true); assert.equal(saved.approverName,'Sample Human'); assert.equal(saved.summarySha256,summaryHash(lines));
});
test('failed persistence yields no authorization',async()=>{
  await assert.rejects(persistApprovedDecision(claims,{lines,certificate_verdict:'PASS',status:'OPTIMAL'},approval,'run-1','Sample Human',true,async()=>{throw Error('database unavailable');}),/database unavailable/);
});
test('altered shown hash is rejected without writes',async()=>{
  const r=await persistApprovedDecision(claims,{lines,certificate_verdict:'PASS',status:'OPTIMAL'},{...approval,summarySha256:'0'.repeat(64)},'run-1','Sample Human',true,async()=>assert.fail('must not write'));
  assert.deepEqual(r,{ok:false,error:'SUMMARY_HASH_MISMATCH'});
});
