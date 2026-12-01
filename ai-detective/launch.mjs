import {spawn} from 'node:child_process';
import path from 'node:path';
import {createServer,VERSION,instanceKey,serverRevision} from './echo/server.mjs';
const base=import.meta.dirname,url='http://127.0.0.1:4604';
try{await fetch('http://127.0.0.1:11435/api/tags',{signal:AbortSignal.timeout(2000)});}catch{
 const child=spawn(path.join(process.env.LOCALAPPDATA||'','Programs','Ollama','ollama.exe'),['serve'],{detached:true,windowsHide:true,stdio:'ignore',env:{...process.env,OLLAMA_HOST:'127.0.0.1:11435',OLLAMA_MODELS:path.join(base,'models')}});child.on('error',e=>console.log('Ollama unavailable: '+e.message));child.unref();
}
let existing;try{existing=await (await fetch(url+'/api/status',{signal:AbortSignal.timeout(2000)})).json();}catch{}
if(existing){if(existing.instanceKey!==instanceKey)throw Error('Port 4604 belongs to another app.');if(existing.serverRevision!==serverRevision)throw Error('An older preview server is running. Close its console with Ctrl+C, then run this launcher again.');console.log('Detective preview already running: '+url);}else{const server=createServer(4604);server.on('error',e=>{console.error(e.message);process.exitCode=1;});server.listen(4604,'127.0.0.1',()=>console.log('ECHO '+VERSION+' ready: '+url+'\nKeep this window open. Ctrl+C stops the preview. Original app uses port 4600.'));}
if(process.env.ECHO_NO_BROWSER!=='1')spawn('powershell.exe',['-NoProfile','-NonInteractive','-Command',"Start-Process 'http://127.0.0.1:4604/'"],{windowsHide:true,stdio:'ignore'});
