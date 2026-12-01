import {readFile} from 'node:fs/promises';
import {parseLogFile} from '../dist/log-parsers.js';
const base=process.env.ECHO_TEST_URL||'http://127.0.0.1:4601';
const status=await(await fetch(base+'/api/llm/models')).json();console.log(JSON.stringify(status));
const evidence=(await parseLogFile(await readFile(new URL('../dist/samples/raw/windows-security.xml',import.meta.url),'utf8'),'windows-security.xml')).events.slice(0,2);
const start=Date.now();const response=await fetch(base+'/api/llm/chat',{method:'POST',headers:{'Content-Type':'application/json','X-Echo-Request':'1'},body:JSON.stringify({model:'qwen3:0.6b',question:'Give one observation and one possible benign alternative. Do not conclude compromise. Cite evidence IDs.',evidence})});
const result=await response.json();console.log(JSON.stringify({status:response.status,seconds:Math.round((Date.now()-start)/1000),...result},null,2));
if(!response.ok)process.exitCode=1;
