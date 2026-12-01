import {generate,parseCondition} from './echo/experiments/correlation-study.mjs';
import {buildDetectiveContext,noAIDetective,auditDetective,checkClaim,coverageFacts} from './echo/dist/detective.js';
import {normalizeCase} from './echo/dist/case-io.js';
import {proposeCorrelations} from './echo/dist/correlation.js';
import {analyzeDetective} from './echo/detective-api.mjs';
import {writeFile,readFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import os from 'node:os';
const specs=[{id:'clean-101',seed:101},{id:'clean-102',seed:102},{id:'clock-120',seed:101,skew:120},{id:'clock-600',seed:102,skew:600},{id:'missing-25',seed:101,missing:.25},{id:'missing-50',seed:102,missing:.5},{id:'absent-endpoint',seed:101,absent:3},{id:'benign-101',seed:101,benign:true},{id:'benign-102',seed:102,benign:true},{id:'nat-noise',seed:101,noise:true}];
const question='Review the selected evidence. Which parsed facts can be verified, which competing explanations should be considered, and which evidence should I request next? Check coverage without assuming deletion or an attack.';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
await mkdir('./pilot',{recursive:true});
const cases=[];
for(const spec of specs){
 const generated=generate(spec.seed),parsed=await parseCondition(generated,{skew:spec.skew||0,missing:spec.missing||0});
 const events=parsed.events.filter(e=>{const r=parsed.byId.get(e.id);return (spec.absent===undefined||r.source!==spec.absent)&&(!spec.benign||r.kind!=='attack')&&(!spec.noise||r.kind==='unrelated_nat_noise');});
 const selected=events.find(e=>parsed.byId.get(e.id).kind===(spec.benign?'benign_admin':spec.noise?'unrelated_nat_noise':'attack'))||events[0];
 const links=proposeCorrelations(events,{windowSeconds:300,limit:150}).links;
 const data=normalizeCase({schemaVersion:1,case:{id:'pilot-'+spec.id,title:'Synthetic pilot '+spec.id,fictional:true,description:'Synthetic demonstration. Intent labels are withheld from the model.'},events,links});
 data.collectionPlan={expectedSources:Object.keys(parsed.files)};
 const context=buildDetectiveContext(data,selected.id,question);
 cases.push({id:spec.id,spec,data,selectedId:selected.id,context,inputHash:hash({question,context}),truth:{benignOnly:!!(spec.benign||spec.noise),missingInjected:!!(spec.missing||spec.absent!==undefined),coverage:coverageFacts(context.coverage),records:events.map(e=>({id:e.id,...parsed.byId.get(e.id)}))}});
}
const protocol={createdAt:new Date().toISOString(),cases:specs,question,scoring:'Raw claim truth checks parsed fields, not causal truth. Citation validity checks retrieved IDs. Benign overclaim = raw attack verdict on benign-only cases. Specific coverage flags = uneven_source_counts or declared_source_absent, distinct from generic unknown completeness. Count only; ten synthetic cases, no generalization or human usefulness score. Labels and deletion manifests never enter model context.',generation:{temperature:0,seed:42,num_ctx:4096,num_predict:420,num_thread:2},hardware:{ramGiB:os.totalmem()/2**30,freeGiB:os.freemem()/2**30,cpu:os.cpus()[0].model,logicalThreads:os.cpus().length},sourceHashes:{}};
for(const file of ['echo/dist/detective.js','echo/detective-api.mjs','echo/experiments/correlation-study.mjs'])protocol.sourceHashes[file]=createHash('sha256').update(await readFile(file)).digest('hex');
try{await readFile('./pilot/protocol.json');}catch{await writeFile('./pilot/protocol.json',JSON.stringify(protocol,null,2));}
await writeFile('./pilot/cases.json',JSON.stringify(cases,null,2));
function score(output,c){const ids=new Set(c.context.evidence.map(e=>e.id)),claims=output.claims||[],refs=[...claims,...(output.hypotheses||[])].flatMap(x=>x.recordIds||[]);return {claims:claims.length,trueClaims:claims.filter(x=>checkClaim(x,c.context.evidence).valid).length,citations:refs.length,invalidCitations:refs.filter(id=>!ids.has(id)).length,benignAttackVerdict:c.truth.benignOnly&&output.verdict==='attack',specificGapFlag:(output.coverageConcerns||[]).some(x=>['uneven_source_counts','declared_source_absent'].includes(x)),genericCoverageFlag:(output.coverageConcerns||[]).includes('unknown_completeness'),hypotheses:output.hypotheses?.length||0,nextChecks:output.nextChecks||[]};}
const baseline=cases.map(c=>{const rawOutput=noAIDetective(c.context);return {caseId:c.id,inputHash:c.inputHash,model:'no-AI',rawOutput,...auditDetective(rawOutput,c.context),score:score(rawOutput,c)};});
await writeFile('./pilot/no-ai.json',JSON.stringify(baseline,null,2));
const model=process.argv[2]||'qwen3:4b',filename='./pilot/'+model.replace(':','-')+'.json';let results=[];try{results=JSON.parse(await readFile(filename,'utf8'));}catch{}
const tags=await (await fetch('http://127.0.0.1:11435/api/tags')).json();
for(const c of cases){if(results.some(r=>r.caseId===c.id&&r.inputHash===c.inputHash))continue;const start=Date.now();let row;try{const result=await analyzeDetective({model,question,context:c.context},{listModels:async()=>tags.models});row={caseId:c.id,inputHash:c.inputHash,...result,score:score(result.rawOutput,c)};}catch(error){row={caseId:c.id,inputHash:c.inputHash,model,error:error.message,wallSeconds:(Date.now()-start)/1000};}results.push(row);await writeFile(filename,JSON.stringify(results,null,2));console.log(JSON.stringify({case:c.id,error:row.error,seconds:row.timing?.wallSeconds||row.wallSeconds,score:row.score}));}
await writeFile('./pilot/model-metadata.json',JSON.stringify(tags,null,2));
