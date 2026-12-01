import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {summarize} from './correlation-study.mjs';

const output=path.resolve(process.argv[2]||'../research/data');
const rows=JSON.parse(await readFile(path.join(output,'results.json'),'utf8'));
const study=JSON.parse(await readFile(path.join(output,'study.json'),'utf8'));
assert.equal(rows.length,8640);
assert.equal(new Set(rows.map(r=>[r.seed,r.window,r.skew,r.missing,r.method,r.cap].join('|'))).size,8640);
assert.deepEqual(summarize(rows),study.summary);
for(const r of rows){
  assert.equal(r.tp+r.fp,r.proposals);assert.equal(r.attackTP+r.benignTP,r.tp);
  assert.equal(r.tp+r.fnSurviving,r.availablePositives);assert.equal(r.originalPositives,60);
  assert.equal(r.records,64-Math.floor(64*r.missing));
  assert.equal(r.precision,r.proposals?r.tp/r.proposals:null);
  assert.equal(r.recallFull,r.tp/60);assert.ok(r.natFP<=r.fp);
  if(r.cap===10000)assert.equal(r.truncated,false);
}
for(const control of study.correction){
  const base=rows.find(r=>r.seed===control.seed&&r.window===control.window&&r.method==='all'&&r.cap===10000&&r.skew===0&&r.missing===0);
  for(const metric of ['tp','fp','proposals','precision','recallSurviving'])assert.equal(control[metric],base[metric]);
}
for(const [file,expected] of Object.entries(study.sourceHashes)){
  const bytes=await readFile(new URL('../'+file,import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),expected,`Source differs: ${file}`);
}
const audit={auditedAt:new Date().toISOString(),factorialRows:rows.length,uniqueRows:rows.length,
  summaryGroups:study.summary.length,clockCorrectionControls:study.correction.length,
  noUncappedTruncation:true,allMetricIdentitiesValid:true,summaryMatchesRawRows:true,sourceHashesMatch:true,
  citationGateProbes:study.citationGateProbes.map(p=>({name:p.name,accepted:p.accepted}))};
await writeFile(path.join(output,'audit.json'),JSON.stringify(audit,null,2));
console.log(JSON.stringify(audit,null,2));
