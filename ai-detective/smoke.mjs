import {generate,parseCondition} from './echo/experiments/correlation-study.mjs';
import {buildDetectiveContext} from './echo/dist/detective.js';
import {proposeCorrelations} from './echo/dist/correlation.js';
import {analyzeDetective} from './echo/detective-api.mjs';
import {writeFile} from 'node:fs/promises';
const c=await parseCondition(generate(101),{});
const context=buildDetectiveContext({events:c.events,links:proposeCorrelations(c.events).links},c.events[0].id);
const start=Date.now();
try {const result=await analyzeDetective({model:'qwen3:4b',question:'Which competing explanations and evidence requests should I investigate?',context},{listModels:async()=>[{name:'qwen3:4b'}]});await writeFile('./pilot/smoke-4b.json',JSON.stringify(result,null,2));console.log(JSON.stringify({seconds:(Date.now()-start)/1000,timing:result.timing,claims:result.audit.acceptedClaims.length,rejected:result.audit.rejected}));}catch(e){await writeFile('./pilot/smoke-4b.json',JSON.stringify({error:e.message,seconds:(Date.now()-start)/1000},null,2));console.log(e.message);}
