import {test} from 'node:test';
import assert from 'node:assert/strict';
import {proposeCorrelations,correlationSummary} from '../dist/correlation.js';
const events=n=>Array.from({length:n},(_,i)=>({id:`E${i}`,timestamp:'2026-10-24T21:00:00Z',source:`Source ${i}`,fields:{user:'shared'}}));
test('a capped search reports an exact full count and preserves its chronological prefix',()=>{
  const all=proposeCorrelations(events(20),{limit:10000});
  const capped=proposeCorrelations(events(20));
  assert.equal(all.links.length,190);assert.equal(capped.links.length,150);
  assert.deepEqual(capped.links,all.links.slice(0,150));assert.equal(capped.totalCandidates,190);
  assert.equal(capped.candidateCountExact,true);assert.equal(capped.truncated,true);
  assert.match(correlationSummary(capped),/Showing 150 of 190/);
  assert.match(correlationSummary(capped),/40 more available/);
  const next=proposeCorrelations(events(20),{existingLinks:capped.links});
  assert.equal(next.links.length,40);assert.equal(next.totalCandidates,40);
  assert.equal(next.truncated,false);
});
test('exactly 150 candidates is complete rather than a false truncation warning',()=>{
  const result=proposeCorrelations(events(25),{fields:['user'],limit:150,
    existingLinks:proposeCorrelations(events(25),{limit:10000}).links.slice(0,150)});
  assert.equal(result.links.length,150);assert.equal(result.totalCandidates,150);
  assert.equal(result.truncated,false);assert.match(correlationSummary(result),/Showing all 150/);
});
test('the comparison budget yields a lower bound rather than a false exact total',()=>{
  const result=proposeCorrelations(events(450));
  assert.equal(result.comparisons,100000);assert.equal(result.totalCandidates,100000);
  assert.equal(result.candidateCountExact,false);assert.equal(result.truncated,true);
  assert.match(correlationSummary(result),/at least 100000/);
  assert.match(correlationSummary(result),/total is unknown/);
});
test('candidate totals exclude same-source records and pairs already reviewed',()=>{
  const records=events(6).map((e,i)=>({...e,provenance:{sha256:`collection-${Math.floor(i/2)}`}}));
  const first=proposeCorrelations(records);assert.equal(first.totalCandidates,12);
  const decisions=first.links.slice(0,2).map((l,i)=>Object.freeze({...l,status:i?'accepted':'rejected'}));
  const result=proposeCorrelations(records,{existingLinks:decisions});
  assert.equal(result.totalCandidates,10);assert.equal(result.links.length,10);
  assert.ok(result.links.every(l=>!decisions.some(d=>d.id===l.id)));
  assert.deepEqual(decisions.map(l=>l.status),['rejected','accepted']);
});
