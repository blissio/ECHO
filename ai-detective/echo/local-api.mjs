import {spawn} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {analyzeDetective} from './detective-api.mjs';
const ollama=process.env.ECHO_OLLAMA_URL||'http://127.0.0.1:11435';
const ollamaAddress=new URL(ollama);if(ollamaAddress.protocol!=='http:'||!['127.0.0.1','localhost','[::1]'].includes(ollamaAddress.hostname)||ollamaAddress.username||ollamaAddress.password)throw Error('Ollama must use same-computer loopback HTTP.');
export function permittedRequest(req,port){const hosts=new Set([`127.0.0.1:${port}`,`localhost:${port}`]);if(!hosts.has(req.headers.host))return false;const origin=req.headers.origin;return (!origin||origin===`http://${req.headers.host}`)&&req.headers['sec-fetch-site']!=='cross-site';}
async function body(req,limit){let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>limit)throw Error('Request exceeds the local API size limit.');chunks.push(chunk);}return Buffer.concat(chunks);}
async function models(){const r=await fetch(ollama+'/api/tags',{signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error(`Ollama model list returned HTTP ${r.status}.`);const data=await r.json();return (data.models||[]).filter(m=>typeof m.name==='string'&&!/cloud/i.test(m.name)&&!m.remote_host&&m.size>0).map(m=>({name:m.name,size:m.size}));}
export async function analyze(payload,{fetchImpl=fetch,listModels=models,signal}={}){return analyzeDetective(payload,{fetchImpl,listModels,signal,ollama,timeoutMs:payload?.timeoutSeconds===600?600000:240000});}
export async function convertEvtx(buffer){
  if(process.platform!=='win32')throw Error('Binary EVTX conversion requires the Windows local server. Export XML for other platforms.');
  if(buffer.subarray(0,8).toString('binary')!=='ElfFile\0')throw Error('File is not a Windows EVTX file.');
  const dir=await mkdtemp(path.join(tmpdir(),'echo-evtx-')),file=path.join(dir,'evidence.evtx');
  try{await writeFile(file,buffer);return await new Promise((resolve,reject)=>{const script="$ErrorActionPreference='Stop'; $events=@(Get-WinEvent -Path $env:ECHO_EVTX_PATH -Oldest -MaxEvents 5001); if($events.Count -gt 5000){throw 'More than 5000 records. Export a narrower event range.'}; [Console]::OutputEncoding=[System.Text.Encoding]::UTF8; Write-Output '<Events>'; $events | ForEach-Object { $_.ToXml() }; Write-Output '</Events>'";const child=spawn('powershell.exe',['-NoLogo','-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,env:{...process.env,ECHO_EVTX_PATH:file},stdio:['ignore','pipe','pipe']});let out='',err='',settled=false;const timer=setTimeout(()=>{child.kill();if(!settled){settled=true;reject(Error('EVTX conversion timed out. Export a smaller event range.'));}},45000);child.stdout.on('data',d=>{out+=d.toString('utf8');if(out.length>25*1024*1024)child.kill();});child.stderr.on('data',d=>{err+=d.toString('utf8').slice(0,3000);});child.on('error',error=>{clearTimeout(timer);if(!settled){settled=true;reject(error);}});child.on('close',code=>{clearTimeout(timer);if(settled)return;settled=true;if(code!==0)reject(Error('Windows could not read EVTX: '+err.slice(0,600)));else resolve(out);});});}finally{const target=path.resolve(dir);if(path.dirname(target)!==path.resolve(tmpdir())||!path.basename(target).startsWith('echo-evtx-'))throw Error('Refusing cleanup outside the ECHO temporary import directory.');await rm(target,{recursive:true,force:true});}
}
export async function handleApi(req,res,port){
  const send=(status,data)=>{if(res.destroyed)return;res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));};
  if(!permittedRequest(req,port)){send(403,{error:'Local API accepts same-origin loopback requests only.'});return;}
  try{
    if(req.url==='/api/llm/models'&&req.method==='GET'){try{send(200,{available:true,models:await models()});}catch(error){send(200,{available:false,models:[],message:'ECHO is running, but could not read the Ollama model list at the configured loopback endpoint. '+(error.name==='TimeoutError'?'The connection timed out.':error.message)+' Start Ollama, then retry the connection.'});}return;}
    if(req.method!=='POST'||req.headers['x-echo-request']!=='1'){send(405,{error:'Unsupported local API request.'});return;}
    if(req.url==='/api/evtx'){const buffer=await body(req,5*1024*1024);send(200,{xml:await convertEvtx(buffer)});return;}
    if(req.url==='/api/llm/chat'){if(!req.headers['content-type']?.startsWith('application/json'))throw Error('Expected JSON.');const payload=JSON.parse((await body(req,100000)).toString('utf8'));const controller=new AbortController();res.on('close',()=>{if(!res.writableEnded)controller.abort();});send(200,await analyze(payload,{signal:controller.signal}));return;}
    send(404,{error:'Unknown local API route.'});
  }catch(error){send(400,{error:error.name==='TimeoutError'?'Local model timed out. Try a narrower question.':error.message});}
}
