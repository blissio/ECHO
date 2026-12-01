import {spawn} from 'node:child_process';
import path from 'node:path';
import {createServer,VERSION,instanceKey,serverRevision} from '../server.mjs';
const workspace=path.resolve(import.meta.dirname,'..'),url='http://127.0.0.1:4600';
function runPowerShell(script,env={}){return new Promise((resolve,reject)=>{const p=spawn('powershell.exe',['-NoLogo','-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,env:{...process.env,...env},stdio:['ignore','pipe','pipe']});let out='',err='';p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>err+=d);p.on('error',reject);p.on('close',code=>code===0?resolve(out):reject(Error(err.trim()||'Could not restart the older ECHO server.')));});}
async function openBrowser(){if(process.env.ECHO_NO_BROWSER==='1')return;await runPowerShell("Start-Process 'http://127.0.0.1:4600/'");}
async function start(){
  let occupied=false;
  try{const r=await fetch(url+'/api/status',{signal:AbortSignal.timeout(3000)});occupied=true;if(r.ok){const status=await r.json();if(status.app==='ECHO'&&status.version===VERSION&&status.instanceKey===instanceKey&&status.serverRevision===serverRevision){console.log(`ECHO ${VERSION} is already running at ${url}. Keep its original server window open.`);await openBrowser();return;}}}catch{}
  if(occupied){
    const page=await fetch(url+'/',{signal:AbortSignal.timeout(3000)});if(!(await page.text()).includes('ECHO'))throw Error('Port 4600 belongs to another application. ECHO will not stop it.');
    console.log('An older ECHO server is still running. Replacing the server for this project; browser-saved cases are retained.');
    const script="$ErrorActionPreference='Stop'; $listeners=@(Get-NetTCPConnection -LocalPort 4600 -State Listen -ErrorAction Stop); foreach($listener in $listeners){ $item=Get-CimInstance Win32_Process -Filter ('ProcessId = '+$listener.OwningProcess); $isNode=([System.IO.Path]::GetFileName($item.ExecutablePath) -ieq 'node.exe'); $sameProject=$item.CommandLine -and (($item.CommandLine.IndexOf($env:ECHO_SERVER_ENTRY,[StringComparison]::OrdinalIgnoreCase) -ge 0) -or ($item.CommandLine.IndexOf($env:ECHO_LAUNCHER_ENTRY,[StringComparison]::OrdinalIgnoreCase) -ge 0)); if(-not ($isNode -and $sameProject)){throw 'The port owner cannot be verified as this project. Close its ECHO server window manually, then relaunch.'}; Stop-Process -Id $listener.OwningProcess -ErrorAction Stop; Write-Output 'Stopped the verified older ECHO process.' }";
    console.log((await runPowerShell(script,{ECHO_SERVER_ENTRY:path.join(workspace,'server.mjs'),ECHO_LAUNCHER_ENTRY:path.join(workspace,'scripts','launch-echo.mjs')})).trim());
    await new Promise(resolve=>setTimeout(resolve,500));
  }
  const server=createServer(4600);
  server.once('error',error=>{console.error(error.code==='EADDRINUSE'?'Port 4600 is still in use. Close the old ECHO server window and run this launcher again.':error.message);process.exitCode=1;});
  server.listen(4600,'127.0.0.1',async()=>{console.log(`ECHO ${VERSION} ready: ${url}\nKeep this window open. Press Ctrl+C to stop ECHO.`);try{await openBrowser();}catch(error){console.log('Open '+url+' in your browser. '+error.message);}});
}
start().catch(error=>{console.error(error.message);process.exitCode=1;});
