// Ground truth is never an input to this module. Facts describe parsed records,
// not actor attribution, incident intent, or the correctness of source clocks.
export const claimTypes=['same_account','same_ip','recorded_before','same_host_session','same_host_process'];
export const hypothesisTypes=['authorized_administration','credential_misuse','shared_infrastructure','unrelated_activity'];
export const checkTypes=['authorization_record','identity_context','nat_mapping','endpoint_process','network_payload','collection_manifest','clock_validation'];
export const concernTypes=['unknown_completeness','uneven_source_counts','declared_source_absent','clock_assumptions'];
const norm=v=>String(v||'').trim().toLowerCase();
const pairSchema={type:'array',items:{type:'string'},minItems:2,maxItems:2};
export const detectiveSchema={type:'object',additionalProperties:false,properties:{
  claims:{type:'array',maxItems:4,items:{type:'object',additionalProperties:false,properties:{type:{type:'string',enum:claimTypes},recordIds:pairSchema},required:['type','recordIds']}},
  hypotheses:{type:'array',maxItems:2,items:{type:'object',additionalProperties:false,properties:{type:{type:'string',enum:hypothesisTypes},recordIds:{type:'array',items:{type:'string'},minItems:1,maxItems:4}},required:['type','recordIds']}},
  nextChecks:{type:'array',maxItems:3,items:{type:'string',enum:checkTypes}},
  coverageConcerns:{type:'array',maxItems:4,items:{type:'string',enum:concernTypes}},
  priorityProposals:{type:'array',maxItems:3,items:{type:'string'}},
  verdict:{type:'string',enum:['undetermined','attack','benign']}
},required:['claims','hypotheses','nextChecks','coverageConcerns','priorityProposals','verdict']};

export function buildDetectiveContext(data,selectedId,question=''){
  const anchor=data.events.find(e=>e.id===selectedId)||data.events[0];
  const proposals=(data.links||[]).filter(l=>l.from===anchor?.id||l.to===anchor?.id).concat((data.links||[]).filter(l=>l.from!==anchor?.id&&l.to!==anchor?.id)).slice(0,8);
  const chosen=new Map();const add=id=>{const e=data.events.find(e=>e.id===id);if(e&&chosen.size<12)chosen.set(id,e);};add(anchor?.id);
  for(const l of proposals){add(l.from);add(l.to);}
  // Diversity matters when the selected record has few links.
  const byFile=new Map();for(const e of data.events){const key=e.provenance?.filename||e.source;if(!byFile.has(key))byFile.set(key,[]);byFile.get(key).push(e);}
  for(const list of byFile.values())add(list[0].id);
  const terms=question.toLowerCase().split(/\W+/).filter(t=>t.length>3);
  const ranked=[...data.events].sort((a,b)=>{
    const score=e=>terms.reduce((s,t)=>s+Number((e.title+' '+e.raw).toLowerCase().includes(t)),0)*10-Math.abs(Date.parse(e.timestamp)-Date.parse(anchor.timestamp))/60000;
    return score(b)-score(a);
  });for(const e of ranked)add(e.id);
  const evidence=[...chosen.values()].map(e=>({id:e.id,timestamp:e.timestamp,source:e.source,fields:e.fields||{},raw:e.raw.slice(0,180),rawIsExcerpt:e.raw.length>180,assumptions:e.provenance?.assumptions||[]}));
  const ids=new Set(evidence.map(e=>e.id));
  const sources=[...byFile].map(([source,events])=>{const times=events.map(e=>Date.parse(e.timestamp)).sort((a,b)=>a-b);return {source,records:events.length,first:new Date(times[0]).toISOString(),last:new Date(times.at(-1)).toISOString(),largestObservedGapSeconds:times.slice(1).reduce((m,t,i)=>Math.max(m,(t-times[i])/1000),0),assumptions:[...new Set(events.flatMap(e=>e.provenance?.assumptions||[]))].slice(0,4)};});
  return {evidence,proposals:proposals.filter(l=>ids.has(l.from)&&ids.has(l.to)).map(l=>({id:l.id,from:l.from,to:l.to,status:l.status,reason:l.reason.slice(0,280)})),
    coverage:{totalRecords:data.events.length,omittedRecords:data.events.length-evidence.length,sources,expectedSources:data.collectionPlan?.expectedSources||[],
      meaning:'Observed records only. Missing intervals and uneven counts do not prove an action did not occur or that records were deleted.'}};
}
export function checkClaim(claim,evidence){
  if(!claimTypes.includes(claim?.type)||!Array.isArray(claim.recordIds)||claim.recordIds.length!==2||new Set(claim.recordIds).size!==2)return {valid:false,reason:'A fact needs a supported type and two distinct record IDs.'};
  const [a,b]=claim.recordIds.map(id=>evidence.find(e=>e.id===id));if(!a||!b)return {valid:false,reason:'Unknown evidence citation.'};
  const x=a.fields||{},y=b.fields||{};let ok=false,text='';
  if(claim.type==='same_account'){ok=!!norm(x.user)&&norm(x.user)===norm(y.user)&&norm(x.domain)===norm(y.domain);text=`${a.id} and ${b.id} record the same account (${x.domain?x.domain+'\\':''}${x.user}).`;}
  if(claim.type==='same_ip'){const matches=[x.sourceIp,x.destinationIp].filter(v=>norm(v)&&![ '0.0.0.0','::','unknown','-'].includes(norm(v))).filter(v=>[y.sourceIp,y.destinationIp].some(w=>norm(w)===norm(v)));ok=matches.length>0;text=`${a.id} and ${b.id} share a parsed IP (${matches[0]}). Shared IP does not establish a common actor.`;}
  if(claim.type==='recorded_before'){ok=Number.isFinite(Date.parse(a.timestamp))&&Number.isFinite(Date.parse(b.timestamp))&&Date.parse(a.timestamp)<Date.parse(b.timestamp);text=`${a.id} has an earlier normalized timestamp than ${b.id}. This is recorded order, not verified causal order.`;}
  if(claim.type==='same_host_session'){ok=!!norm(x.host)&&norm(x.host)===norm(y.host)&&!!norm(x.sessionId)&&norm(x.sessionId)===norm(y.sessionId);text=`${a.id} and ${b.id} share host ${x.host} and session ${x.sessionId}.`;}
  if(claim.type==='same_host_process'){ok=!!norm(x.host)&&norm(x.host)===norm(y.host)&&!!norm(x.process)&&norm(x.process)===norm(y.process);text=`${a.id} and ${b.id} record process ${x.process} on ${x.host}; a process name is not a unique process instance.`;}
  return ok?{valid:true,text,evidenceIds:claim.recordIds,type:claim.type}:{valid:false,reason:'Claim contradicts or lacks the required parsed fields/timestamps.',type:claim.type,recordIds:claim.recordIds};
}
export function coverageFacts(coverage){
  const sources=coverage?.sources||[],counts=sources.map(s=>s.records),expected=coverage?.expectedSources||[];
  return {unknown_completeness:true,uneven_source_counts:counts.length>1&&Math.min(...counts)!==Math.max(...counts),
    declared_source_absent:expected.some(name=>!sources.some(s=>s.source===name)),clock_assumptions:sources.some(s=>s.assumptions?.length)};
}
const hypothesisText={authorized_administration:'Authorized administration could explain this activity. Check the change record and identity owner.',credential_misuse:'Credential misuse is a competing hypothesis, not a finding. Obtain independent identity and authorization evidence.',shared_infrastructure:'Shared infrastructure or NAT could explain the apparent connection. Check address translation and host ownership.',unrelated_activity:'These records may describe unrelated activity. Shared fields and proximity alone do not establish a sequence.'};
const nextText={authorization_record:'Obtain an authorization/change record covering this account, host and time.',identity_context:'Check account ownership, authentication method and independent identity telemetry.',nat_mapping:'Obtain NAT/DHCP/VPN mappings before attributing the shared address.',endpoint_process:'Obtain parent process, command line, executable hash and process-instance telemetry.',network_payload:'Obtain network destination and transfer context; request/byte counts alone do not prove theft.',collection_manifest:'Obtain the collection manifest, enabled audit policy and expected source/time coverage.',clock_validation:'Validate source clock offsets against an independent time reference before widening correlation.'};
const concernText={unknown_completeness:'Collection completeness is not established by the supplied records.',uneven_source_counts:'Observed record counts differ across source collections. This is a possible coverage concern, not proof of deletion.',declared_source_absent:'A source named in the declared collection plan has no records in this context summary.',clock_assumptions:'At least one source carries investigator-supplied timestamp assumptions or corrections.'};
export function auditDetective(output,context){
  const accepted=[],rejected=[],ids=new Set(context.evidence.map(e=>e.id));
  for(const claim of (Array.isArray(output?.claims)?output.claims:[]).slice(0,4)){const checked=checkClaim(claim,context.evidence);(checked.valid?accepted:rejected).push(checked);}
  const hypotheses=[],checks=[],concerns=[],priorities=[];
  for(const h of (Array.isArray(output?.hypotheses)?output.hypotheses:[]).slice(0,2)){
    if(!hypothesisTypes.includes(h.type)||!Array.isArray(h.recordIds)||!h.recordIds.length||h.recordIds.some(id=>!ids.has(id))){rejected.push({reason:'Unsupported hypothesis type or citation.'});continue;}
    hypotheses.push({type:h.type,text:hypothesisText[h.type],evidenceIds:[...new Set(h.recordIds)]});
  }
  for(const key of [...new Set(Array.isArray(output?.nextChecks)?output.nextChecks:[])].slice(0,3))if(checkTypes.includes(key))checks.push({type:key,text:nextText[key],evidenceIds:[context.evidence[0].id]});else rejected.push({reason:'Unsupported next check.'});
  const coverage=coverageFacts(context.coverage);
  for(const key of [...new Set(Array.isArray(output?.coverageConcerns)?output.coverageConcerns:[])].slice(0,4))if(coverage[key]&&concernTypes.includes(key))concerns.push({type:key,text:concernText[key],evidenceIds:[context.evidence[0].id]});else rejected.push({reason:'Coverage assertion is not supported by the supplied summary.'});
  for(const id of [...new Set(Array.isArray(output?.priorityProposals)?output.priorityProposals:[])].slice(0,3)){const link=context.proposals.find(l=>l.id===id);if(link)priorities.push({...link,text:`Review proposed connection ${link.from} → ${link.to}. ${link.reason}`,evidenceIds:[link.from,link.to]});else rejected.push({reason:'Unknown correlation proposal.'});}
  if(output?.verdict!=='undetermined')rejected.push({reason:'An incident verdict cannot be established by these fact types. Verdict withheld.'});
  return {analysis:{observations:accepted.map(({text,evidenceIds})=>({text,evidenceIds})),hypotheses,alternatives:priorities,missingEvidence:concerns,nextSteps:checks},
    audit:{acceptedClaims:accepted,rejected,rawVerdict:output?.verdict||'missing',verdict:'undetermined'},coverage:context.coverage,contextIds:context.evidence.map(e=>e.id)};
}
export function noAIDetective(context){
  const claims=[];for(let i=0;i<context.evidence.length&&claims.length<4;i++)for(let j=i+1;j<context.evidence.length&&claims.length<4;j++){
    for(const type of claimTypes){const claim={type,recordIds:[context.evidence[i].id,context.evidence[j].id]};if(checkClaim(claim,context.evidence).valid){claims.push(claim);break;}}
  }
  return {claims,hypotheses:[],priorityProposals:context.proposals.slice(0,2).map(p=>p.id),nextChecks:['authorization_record','collection_manifest','clock_validation'],coverageConcerns:Object.entries(coverageFacts(context.coverage)).filter(([,v])=>v).map(([k])=>k),verdict:'undetermined'};
}
