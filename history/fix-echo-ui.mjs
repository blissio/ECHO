import fs from 'node:fs';
const root='C:/Users/T460S/Desktop/Echo_460/echo/';
let s=fs.readFileSync(root+'dist/investigation-tools.js','utf8');
s="import {discoverModels} from './model-discovery.js';\n"+s;
const start=s.indexOf('export async function aiSettings('),end=s.indexOf('export function retrieveEvidence(',start);if(start<0||end<0)throw Error('Settings anchors missing');
s=s.slice(0,start)+`export async function aiSettings({modal,esc,onChange}){
  modal('<div id="model-loading"><h2>Connect a local model</h2><p role="status">Checking the ECHO server and installed Ollama models…</p></div>');
  const local=['127.0.0.1','localhost','[::1]'].includes(location.hostname);
  const connection=local?await discoverModels():{code:'hosted-page',ready:false,models:[],message:'You are viewing the hosted edition. Open http://127.0.0.1:4600 through Start ECHO.bat to use the model installed on this computer.'};
  if(!$('#model-loading'))return;
  aiConfig.available=connection.ready;aiConfig.models=connection.models;
  const preferred=connection.models.find(m=>m.name===aiConfig.model)?.name||connection.models.find(m=>m.name==='qwen3:0.6b')?.name||connection.models[0]?.name||'';
  modal('<h2>Connect a local model</h2><div class="model-connection '+(connection.ready?'ready':'problem')+'" role="status"><strong>'+(connection.ready?'Ready to connect':'Connection needs attention')+'</strong><p>'+esc(connection.message)+'</p></div><div class="model-diagnostics"><span>ECHO API: <b>'+(['outdated-server','echo-unreachable','wrong-server','hosted-page','api-error'].includes(connection.code)?'unavailable':'connected')+'</b></span><span>Ollama: <b>'+(['ready','no-models'].includes(connection.code)?'connected':'not confirmed')+'</b></span><span>Local models: <b>'+connection.models.length+'</b></span></div><button id="retry-models">Refresh connection / models</button><form id="ai-settings-form" class="case-form" style="margin-top:18px"><label>Installed model<select id="ai-model">'+(connection.models.map(m=>'<option value="'+esc(m.name)+'" '+(m.name===preferred?'selected':'')+'>'+esc(m.name)+' · '+((m.size||0)/1e9).toFixed(2)+' GB</option>').join('')||'<option value="">No model detected — see connection status above</option>')+'</select></label><p id="ai-connect-error" class="error-message" role="alert" hidden></p><div class="actions"><button class="active">'+(aiConfig.enabled?'Save local model':'Enable local model')+'</button><button type="button" id="disable-local-ai">Use evidence tools without AI</button></div></form><p>The selected model runs on this computer. ECHO supplies at most eight retrieved records and checks the returned citations. Interpretations remain unverified.</p><details><summary>Add another installed model</summary><p>Install a model in Ollama, then click Refresh connection / models. For the small model already used by this project:</p><pre class="raw">ollama pull qwen3:0.6b</pre><p>If ECHO reports an outdated server, reopen Start ECHO.bat first. Pulling the model again will not fix an old ECHO server.</p></details>');
  $('#retry-models').onclick=()=>aiSettings({modal,esc,onChange});
  const persist=()=>{try{localStorage.setItem('echo-local-ai',JSON.stringify({enabled:aiConfig.enabled,model:aiConfig.model}));}catch{}onChange();};
  $('#ai-settings-form').onsubmit=e=>{e.preventDefault();const name=$('#ai-model').value;if(!connection.ready||!connection.models.some(m=>m.name===name)){$('#ai-connect-error').hidden=false;$('#ai-connect-error').textContent=connection.message+' After resolving it, click Refresh connection / models.';return;}aiConfig.enabled=true;aiConfig.model=name;persist();};
  $('#disable-local-ai').onclick=()=>{aiConfig.enabled=false;persist();};
}
`+s.slice(end);
fs.writeFileSync(root+'dist/investigation-tools.js',s);
s=fs.readFileSync(root+'dist/workstation.js','utf8');
function replace(old,next){if(!s.includes(old))throw Error('Missing anchor: '+old.slice(0,100));s=s.replaceAll(old,next);}
s="import {relationshipBoard,compareRelationship} from './relationships.js';\n"+s;
replace("localAnalysis: null, llmBusy: false }", "localAnalysis: null, llmBusy: false, relationshipStatus: 'all', relationshipScope: 'all' }");
replace("view: 'events', search: '', severity: 'all', source: 'all', zoom: false, playing: false, localAnalysis:", "view: 'events', relationshipStatus: 'all', relationshipScope: 'all', search: '', severity: 'all', source: 'all', zoom: false, playing: false, localAnalysis:");
replace("class=\"${state.view === 'graph' ? 'active' : ''}\"><span aria-hidden=\"true\">⌘</span>Relationships", "class=\"${state.view !== 'events' ? 'active' : ''}\"><span aria-hidden=\"true\">⌘</span>Relationships");
replace('<main class="content">','<main class="content" data-view="${state.view}">');
const tabs='<button data-view="graph" class="${state.view === \'graph\' ? \'active\' : \'\'}">Relationship graph</button><button data-view="events" class="${state.view === \'events\' ? \'active\' : \'\'}">Event records</button>';
replace(tabs,'<button data-view="events" class="${state.view === \'events\' ? \'active\' : \'\'}">Event records</button><button data-view="relationships" class="${state.view === \'relationships\' ? \'active\' : \'\'}">Connections</button><button data-view="graph" class="${state.view === \'graph\' ? \'active\' : \'\'}">Host overview</button>');
replace("state.view === 'events' ? 'records' : 'graph'", "state.view === 'events' ? 'records' : state.view");
replace("${state.view === 'graph' ? graph() : `<div class=\"eventlist\">${table(visible)}</div>`}", "${state.view === 'relationships' ? relationshipBoard(active,{status:state.relationshipStatus,scope:state.relationshipScope,selectedId:state.selected,visibleIds:visible.map(x=>x.id),esc}) : state.view === 'graph' ? graph() : `<div class=\"eventlist\">${table(visible)}</div>`}");
replace("$('#nav-graph').onclick = () => { state.view = 'graph'; render(); };", "$('#nav-graph').onclick = () => { state.view = 'relationships'; render(); };");
replace('<strong>Evidence connections</strong>','<strong>${state.view === \'relationships\' ? \'Propose a manual connection\' : \'Selected record connections\'}</strong>');
replace("function bind() {", `function bind() {\n  if($('#relationship-status'))$('#relationship-status').onchange=e=>{state.relationshipStatus=e.target.value;render();};\n  if($('#relationship-scope'))$('#relationship-scope').onchange=e=>{state.relationshipScope=e.target.value;render();};\n  document.querySelectorAll('[data-compare]').forEach(b=>{const show=()=>{const link=active.links.find(l=>l.id===b.dataset.compare);if(link)compareRelationship(link,active,{modal,esc,onDecision:reviewDecision,onSelect:id=>{$('#modal').close();choose(id);},onChallenge:l=>{$('#modal').close();choose(l.from);ask('Challenge this proposed connection between '+l.from+' and '+l.to+': '+l.reason);}});};b.onclick=show;b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show();}};});\n  document.querySelectorAll('[data-find-connections]').forEach(b=>b.onclick=()=>$('#find-connections').click());`);
replace('class="edge ${l.status', 'data-compare="${l.id}" role="button" tabindex="0" aria-label="Compare connected source records" class="edge ${l.status');
replace('Investigation workbench · No automatic verdict','Investigation assistance');
replace(' · ECHO v1.3',' · ECHO v1.4');
replace('<span>Select a node to inspect</span>','<span>Nodes are hosts · Select a line to compare its records</span>');
fs.writeFileSync(root+'dist/workstation.js',s);
