export async function discoverModels(fetchImpl=fetch){
  let response;
  try{response=await fetchImpl('/api/llm/models',{cache:'no-store',signal:AbortSignal.timeout(12000)});}catch{return {code:'echo-unreachable',ready:false,models:[],message:'Cannot reach the ECHO local server. Start ECHO.bat, then retry the connection.'};}
  if(response.status===404)return {code:'outdated-server',ready:false,models:[],message:'This ECHO server is missing the local-AI API. Ollama can be running correctly while this happens. Reopen Start ECHO.bat to replace the older ECHO server, then retry.'};
  if(!response.ok)return {code:'api-error',ready:false,models:[],message:`ECHO model discovery returned HTTP ${response.status}. Reopen the local launcher and retry.`};
  let data;try{data=await response.json();}catch{return {code:'wrong-server',ready:false,models:[],message:'This page is not connected to the ECHO local-AI API. Use http://127.0.0.1:4600 from Start ECHO.bat.'};}
  if(!data||typeof data!=='object'||Array.isArray(data))return {code:'wrong-server',ready:false,models:[],message:'ECHO received an unexpected model-discovery response. Reopen Start ECHO.bat, then retry.'};
  if(data.available!==true)return {code:'ollama-unreachable',ready:false,models:[],message:data.message||'ECHO is running, but cannot reach Ollama at 127.0.0.1:11434. Start Ollama, then retry.'};
  const models=Array.isArray(data.models)?data.models.filter(m=>typeof m.name==='string'&&!/cloud/i.test(m.name)):[];
  if(!models.length)return {code:'no-models',ready:false,models:[],message:'Connected to Ollama, but no installed local models were found. Run ollama pull qwen3:0.6b, then retry.'};
  return {code:'ready',ready:true,models,message:`Connected to Ollama. ${models.length} installed local model${models.length===1?'':'s'} found.`};
}
