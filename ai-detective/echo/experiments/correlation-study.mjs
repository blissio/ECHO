import {mkdir, writeFile, readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {parseLogFile} from '../dist/log-parsers.js';
import {proposeCorrelations} from '../dist/correlation.js';
import {normalizeCase} from '../dist/case-io.js';
import {validateAnalysis} from '../dist/analysis-schema.js';

export const PROTOCOL = {
  seeds: Array.from({length:20},(_,i)=>101+i),
  windows:[30,300,3600], skews:[0,120,600], missing:[0,0.25,0.5],
  profiles:{account:['user'],ip:['ip'],session:['session'],process:['process'],
    account_ip:['user','ip'],session_process:['session','process'],all:['user','ip','session','process']},
  activities:10, recordsPerActivity:4, unrelatedSingletons:24,
  activityOrder:'Five attack and five benign labels shuffled per seed, to avoid placing all attacks before all benign activity under chronological truncation.',
  timestampOrigin:'2026-10-24T21:00:00.000Z',
  groundTruth:'Every unordered cross-collection pair in the same activity; attack and benign activities both count. Singleton noise has no positive pairs.',
  skewDefinition:'Positive offset applied only to the Linux source, before parsing. No correction in factorial runs.',
  missingDefinition:'Uniform deterministic shuffle of all records, removing exactly floor(N*fraction); same deletion set across methods, windows and skew levels for a seed.',
  scoring:'Unordered exact record pairs. Precision=TP/(TP+FP), surviving recall=TP/available positives, full recall=TP/original positives. Empty predictions precision is undefined, not 100%.',
  baseline:'All cross-collection pairs inside the window, without field checks; same time ordering and source exclusion as ECHO.',
  caps:'Uncapped experiment uses limit=10000 (maximum 2016 pairs for 64 records). Operational comparison repeats with the UI default of 150 links. ECHO comparison cap remains 100000.',
  uncertainty:'Twenty seeded synthetic replications, not real incidents or human subjects. Macro mean and sample SD; no population confidence interval or significance claim.'
};
const SOURCES=['windows-security.xml','linux-auth.log','web-access.log','endpoint.jsonl'];
const BASE=Date.parse(PROTOCOL.timestampOrigin);
export function rng(seed){let a=seed>>>0;return ()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
const pair=(a,b)=>[a,b].sort().join('|');
const iso=s=>new Date(BASE+s*1000).toISOString();

export function generate(seed){
  const random=rng(seed), records=[];
  const add=r=>records.push({id:`R${String(records.length+1).padStart(3,'0')}`,...r});
  const kinds=Array.from({length:10},(_,i)=>i<5?'attack':'benign_admin');
  for(let i=kinds.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[kinds[i],kinds[j]]=[kinds[j],kinds[i]];}
  for(let i=0;i<10;i++){
    const kind=kinds[i], activity=`A${i+1}`;
    const start=i*38+Math.floor(random()*12),user=kind==='attack'?`user${i+1}`:'svc_admin';
    const privateIP=`10.20.0.${20+i}`,nat=`198.51.100.${10+i%2}`;
    const windowsHost=`WS-${1+i%3}`,session=`0x${(100+i).toString(16)}`;
    const common={activity,kind,user,session,process:'powershell.exe'};
    // Attack intent exists only in the ground-truth manifest. Parsers/rules see generic records.
    add({...common,source:0,time:start,host:windowsHost,ip:privateIP,action:'logon_success'});
    add({...common,source:1,time:start+8+Math.floor(random()*4),host:`gateway-${i%2+1}`,ip:privateIP,process:'sshd',session:'',action:'logon_success'});
    add({...common,source:2,time:start+16+Math.floor(random()*4),host:'WEB-01',ip:i%3===0?privateIP:nat,session:'',process:'',action:'HTTP'});
    add({...common,source:3,time:start+23+Math.floor(random()*4),host:windowsHost,ip:'',action:'process_created'});
  }
  for(let i=0;i<24;i++){
    add({activity:`N${i+1}`,kind:'unrelated_nat_noise',source:i%4,time:Math.floor(random()*440),
      user:i%3===0?'svc_admin':`visitor${i+1}`,host:i%4===0||i%4===3?`WS-${1+i%3}`:i%4===1?'gateway-1':'WEB-01',
      ip:`198.51.100.${10+i%2}`,session:`noise${i+1}`,process:i%4===3?'powershell.exe':'sshd',action:'event'});
  }
  const truth=new Set();
  for(let i=0;i<records.length;i++)for(let j=i+1;j<records.length;j++)
    if(records[i].activity===records[j].activity&&records[i].source!==records[j].source)truth.add(pair(records[i].id,records[j].id));
  return {seed,records,truth};
}
export function retained(dataset,fraction){
  const ids=dataset.records.map(r=>r.id),random=rng(dataset.seed+9999);
  for(let i=ids.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}
  const deleted=new Set(ids.slice(0,Math.floor(ids.length*fraction)));
  return dataset.records.filter(r=>!deleted.has(r.id));
}
function rawRecord(r,skew){
  const timestamp=iso(r.time+(r.source===1?skew:0));
  if(r.source===0)return `<Event><System><EventID>4624</EventID><TimeCreated SystemTime="${timestamp}"/><Channel>Security</Channel><Computer>${r.host}</Computer></System><EventData><Data Name="TargetUserName">${r.user}</Data><Data Name="IpAddress">${r.ip}</Data><Data Name="TargetLogonId">${r.session}</Data><Data Name="NewProcessName">${r.process}</Data></EventData></Event>`;
  if(r.source===1)return `${timestamp} ${r.host} sshd[1234]: Accepted publickey for ${r.user} from ${r.ip} port 52010 ssh2`;
  if(r.source===2){const d=new Date(timestamp),stamp=`${String(d.getUTCDate()).padStart(2,'0')}/Oct/${d.getUTCFullYear()}:${d.toISOString().slice(11,19)} +0000`;return `${r.ip} - ${r.user} [${stamp}] "GET /records/export HTTP/1.1" 200 2048 "-" "SyntheticClient/1.0"`;}
  return JSON.stringify({'@timestamp':timestamp,host:{name:r.host},user:{name:r.user},process:{name:r.process},session:{id:r.session},message:'Process started by authenticated account',source:'Endpoint telemetry'});
}
export async function parseCondition(dataset,{skew=0,missing=0,correct=false}={}){
  const rows=retained(dataset,missing),events=[],byId=new Map(),files={},diagnostics=[];
  for(let source=0;source<4;source++){
    const sourceRows=rows.filter(r=>r.source===source),body=sourceRows.map(r=>rawRecord(r,skew)).join('\n');
    const text=source===0?`<Events>\n${body}\n</Events>`:body;
    files[SOURCES[source]]=text;
    const result=await parseLogFile(text,SOURCES[source],{...(source===2?{host:'WEB-01'}:{}),...(correct&&source===1?{clockOffsetSeconds:-skew}:{})});
    if(result.rejected.length||result.events.length!==sourceRows.length)throw Error(`Parser dropped generated records: ${JSON.stringify(result.rejected)}`);
    result.events.forEach((event,i)=>{events.push(event);byId.set(event.id,sourceRows[i]);});
    diagnostics.push({filename:SOURCES[source],parser:result.parser,parsed:result.events.length,rejected:result.rejected.length,sha256:result.sha256});
  }
  return {events,byId,files,diagnostics,rows};
}
export function timingOnly(events,windowSeconds,limit=10000){
  const ordered=[...events].sort((a,b)=>Date.parse(a.timestamp)-Date.parse(b.timestamp)),links=[];
  let comparisons=0,truncated=false;
  outer:for(let i=0;i<ordered.length;i++)for(let j=i+1;j<ordered.length;j++){
    const a=ordered[i],b=ordered[j];if((Date.parse(b.timestamp)-Date.parse(a.timestamp))/1000>windowSeconds)break;
    if(++comparisons>100000){truncated=true;break outer;}
    if(a.provenance?.sha256===b.provenance?.sha256)continue;
    links.push({from:a.id,to:b.id});if(links.length>=limit){truncated=true;break outer;}
  }
  return {links,truncated,comparisons};
}
export function score(links,condition,truth){
  const present=new Set(condition.rows.map(r=>r.id));
  const available=[...truth].filter(k=>k.split('|').every(id=>present.has(id))).length;
  const predictions=new Set(links.map(l=>pair(condition.byId.get(l.from).id,condition.byId.get(l.to).id)));
  let tp=0,attackTP=0,benignTP=0,natFP=0;
  const kinds=new Map(condition.rows.map(r=>[r.id,r.kind]));
  for(const k of predictions){const ids=k.split('|');if(truth.has(k)){tp++;if(kinds.get(ids[0])==='attack')attackTP++;else benignTP++;}else if(ids.some(id=>kinds.get(id)==='unrelated_nat_noise'))natFP++;}
  const proposals=predictions.size,fp=proposals-tp;
  return {records:present.size,originalPositives:truth.size,availablePositives:available,tp,fp,fnSurviving:available-tp,
    precision:proposals?tp/proposals:null,recallSurviving:available?tp/available:null,recallFull:tp/truth.size,
    proposals,attackTP,benignTP,natFP};
}
export function summarize(rows){
  const groups=new Map();
  for(const r of rows){const key=[r.window,r.skew,r.missing,r.method,r.cap].join('|');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}
  const metrics=['precision','recallSurviving','recallFull','proposals','tp','fp','natFP','attackTP','benignTP','availablePositives'];
  return [...groups.values()].map(rs=>{const {window,skew,missing,method,cap}=rs[0],o={window,skew,missing,method,cap,n:rs.length,truncatedRuns:rs.filter(r=>r.truncated).length};
    for(const metric of metrics){const values=rs.map(r=>r[metric]).filter(v=>v!==null),mean=values.reduce((a,b)=>a+b,0)/values.length;
      o[metric+'N']=values.length;o[metric]=values.length?mean:null;o[metric+'SD']=values.length>1?Math.sqrt(values.reduce((s,v)=>s+(v-mean)**2,0)/(values.length-1)):null;}
    return o;});
}
function csv(rows){const keys=Object.keys(rows[0]);return keys.join(',')+'\n'+rows.map(r=>keys.map(k=>r[k]===null?'':JSON.stringify(r[k])).join(',')).join('\n')+'\n';}
export async function run(output){
  await mkdir(output,{recursive:true});const results=[],correction=[],datasets=[];
  for(const seed of PROTOCOL.seeds){
    const dataset=generate(seed);datasets.push({seed,records:dataset.records,truth:[...dataset.truth]});
    for(const skew of PROTOCOL.skews)for(const missing of PROTOCOL.missing){
      const condition=await parseCondition(dataset,{skew,missing});
      for(const window of PROTOCOL.windows)for(const method of ['timing_only',...Object.keys(PROTOCOL.profiles)])for(const cap of [10000,150]){
        const result=method==='timing_only'?timingOnly(condition.events,window,cap):proposeCorrelations(condition.events,{windowSeconds:window,fields:PROTOCOL.profiles[method],limit:cap});
        results.push({seed,window,skew,missing,method,cap,...score(result.links,condition,dataset.truth),truncated:result.truncated,comparisons:result.comparisons});
      }
      if(seed===101&&((skew===0&&missing===0)||(skew===120&&missing===0)||(skew===0&&missing===0.25))){
        const folder=path.join(output,'examples',`seed-${seed}_skew-${skew}_missing-${missing}`);await mkdir(folder,{recursive:true});
        for(const [name,text] of Object.entries(condition.files))await writeFile(path.join(folder,name),text);
        await writeFile(path.join(folder,'ground-truth.json'),JSON.stringify({seed,skew,missing,records:condition.rows,originalPairs:[...dataset.truth],parserDiagnostics:condition.diagnostics},null,2));
        const links=proposeCorrelations(condition.events).links;
        const data=normalizeCase({case:{id:`STUDY-${seed}-${skew}-${missing}`,title:`Synthetic study: skew ${skew}s, missing ${missing*100}%`,description:'Fictional benchmark. Ground-truth intent is kept in a separate manifest.',fictional:true},events:condition.events,links});
        await writeFile(path.join(folder,'study.echo.json'),JSON.stringify(data,null,2));
      }
    }
    const corrected=await parseCondition(dataset,{skew:120,correct:true});
    for(const window of PROTOCOL.windows){const r=proposeCorrelations(corrected.events,{windowSeconds:window,limit:10000});correction.push({seed,window,...score(r.links,corrected,dataset.truth)});}
  }
  const sourceFiles=['dist/correlation.js','dist/log-parsers.js','dist/case-io.js','dist/analysis-schema.js','experiments/correlation-study.mjs'];
  const hashes={};for(const f of sourceFiles)hashes[f]=createHash('sha256').update(await readFile(new URL('../'+f,import.meta.url))).digest('hex');
  // Probe the citation gate, not model reasoning. Real IDs do not establish semantic truth.
  const probes=[['supported_reference','A source record exists.',['E1']],['invented_reference','A source record exists.',['DOES-NOT-EXIST']],['missing_reference','A source record exists.',[]],['unsupported_conclusion_real_reference','This single successful login proves data theft.',['E1']]].map(([name,text,evidenceIds])=>{
    const analysis={observations:[{text,evidenceIds}],hypotheses:[],alternatives:[],missingEvidence:[],nextSteps:[]};
    try{validateAnalysis(analysis,new Set(['E1']));return {name,accepted:true,text};}catch(e){return {name,accepted:false,text,error:e.message};}
  });
  const summary=summarize(results),report={executedAt:new Date().toISOString(),node:process.version,protocol:PROTOCOL,sourceHashes:hashes,totalRuns:results.length,summary,correction,citationGateProbes:probes};
  for(const [name,data] of Object.entries({'results.csv':csv(results),'summary.csv':csv(summary),'results.json':JSON.stringify(results,null,2),'study.json':JSON.stringify(report,null,2),'ground-truth-all-seeds.json':JSON.stringify(datasets,null,2)}))await writeFile(path.join(output,name),data);
  console.log(JSON.stringify({output,runs:results.length,replications:PROTOCOL.seeds.length,uncappedConfigurations:summary.filter(r=>r.cap===10000).length,
    selected:summary.filter(r=>r.cap===10000&&r.skew===0&&r.missing===0&&['all','timing_only','account','ip','session','process'].includes(r.method)).map(r=>({window:r.window,method:r.method,precision:r.precision,recall:r.recallSurviving,proposals:r.proposals}))},null,2));
  return report;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await run(path.resolve(process.argv[2]||'experiments/output'));
