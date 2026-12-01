import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generate,retained,parseCondition,score,timingOnly,summarize} from '../experiments/correlation-study.mjs';
import {proposeCorrelations} from '../dist/correlation.js';

test('benchmark ground truth is reproducible and includes attack, benign and unrelated activity',()=>{
  const d=generate(101);assert.deepEqual(d.records,generate(101).records);assert.notDeepEqual(d.records,generate(102).records);
  assert.equal(d.records.length,64);assert.equal(d.truth.size,60);
  assert.equal(d.records.filter(r=>r.kind==='attack').length,20);assert.equal(d.records.filter(r=>r.kind==='benign_admin').length,20);
  assert.equal(retained(d,.25).length,48);assert.equal(retained(d,.5).length,32);
  const half=new Set(retained(d,.5).map(r=>r.id));assert.ok(retained(d,.25).filter(r=>half.has(r.id)).length===32);
});
test('all generated formats parse without labels and known clock correction restores record time',async()=>{
  const d=generate(101),base=await parseCondition(d),skewed=await parseCondition(d,{skew:120}),fixed=await parseCondition(d,{skew:120,correct:true});
  assert.equal(base.events.length,64);assert.equal(base.diagnostics.length,4);assert.ok(base.diagnostics.every(d=>d.rejected===0));
  const times=x=>new Map(x.events.map(e=>[x.byId.get(e.id).id,e.timestamp]));
  assert.deepEqual(times(base),times(fixed));assert.notDeepEqual(times(base),times(skewed));
  assert.ok(base.events.every(e=>!('kind' in e)&&!('activity' in e)&&!e.raw.includes('benign_admin')));
});
test('precision and both recall denominators distinguish wrong links from missing records',()=>{
  const condition={rows:[{id:'a',kind:'attack'},{id:'b',kind:'attack'},{id:'c',kind:'unrelated_nat_noise'}],byId:new Map(['a','b','c'].map(id=>[id,{id}]))};
  const truth=new Set(['a|b','a|deleted']);const r=score([{from:'a',to:'b'},{from:'c',to:'a'}],condition,truth);
  assert.equal(r.precision,.5);assert.equal(r.recallSurviving,1);assert.equal(r.recallFull,.5);assert.equal(r.natFP,1);
  const empty=score([],condition,truth);assert.equal(empty.precision,null);
  const summary=summarize([r,empty])[0];assert.equal(summary.n,2);assert.equal(summary.precisionN,1);assert.equal(summary.precision,.5);
});
test('timing baseline shares source exclusions and operational cap while fields empty yield no ECHO links',async()=>{
  const c=await parseCondition(generate(101));const r=timingOnly(c.events,3600);assert.equal(r.links.length,1536);
  assert.ok(r.links.every(l=>c.byId.get(l.from).source!==c.byId.get(l.to).source));
  const capped=timingOnly(c.events,3600,150);assert.equal(capped.links.length,150);assert.equal(capped.truncated,true);
  assert.equal(proposeCorrelations(c.events,{windowSeconds:3600,fields:[]}).links.length,0);
});
