import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
const read=async f=>JSON.parse(await readFile('./pilot/'+f,'utf8'));
const cases=await read('cases.json'),baseline=await read('no-ai.json'),small=await read('qwen3-0.6b.json');
const smoke=await read('smoke-4b.json');
const larger={caseId:'initial-smoke',model:'qwen3:4b · initial smoke',error:smoke.error||'See separate feasibility record',wallSeconds:smoke.seconds,feasibilityOnly:true,note:'Separate seed-101 smoke request using the first parsed record as anchor and no declared collection plan. Not a matched pilot-case input; see smoke.mjs.'};
let extra=[];try{extra=await read('qwen3-4b-offline.json');}catch{}
const results=[...baseline,...small,larger,...extra];
await writeFile('./pilot/results.json',JSON.stringify(results,null,2));
const out='./echo/dist/pilot';await mkdir(out,{recursive:true});
for(const file of ['cases.json','results.json','protocol.json','model-metadata.json','smoke-4b.json'])try{await copyFile('./pilot/'+file,out+'/'+file);}catch{}
for(const c of cases)await writeFile(out+'/'+c.id+'.echo.json',JSON.stringify(c.data,null,2));
console.log(JSON.stringify({cases:cases.length,results:results.length,smallCompleted:small.length}));
