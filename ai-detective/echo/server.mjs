import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {handleApi,permittedRequest} from './local-api.mjs';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
export const VERSION='1.5.0-detective-preview';
export const instanceKey=createHash('sha256').update(path.resolve(import.meta.dirname).toLowerCase()).digest('hex').slice(0,16);
export const serverRevision=createHash('sha256').update(['server.mjs','local-api.mjs','dist/analysis-schema.js','dist/detective.js','detective-api.mjs'].map(file=>readFileSync(path.join(import.meta.dirname,file),'utf8')).join('\n')).digest('hex').slice(0,16);
const root=path.join(import.meta.dirname,'dist');
export function createServer(port=4604){return http.createServer(async(req,res)=>{
  const boundPort=req.socket.localPort||port;
  if(!permittedRequest(req,boundPort)){res.writeHead(403);return res.end('Only same-origin local requests are accepted.');}
  if(req.url==='/api/status'&&req.method==='GET'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify({app:'ECHO',version:VERSION,apiVersion:2,instanceKey,serverRevision,features:['local-llm','evtx','raw-import','typed-claim-audit','collection-coverage']}));}
  if(req.url.startsWith('/api/'))return handleApi(req,res,boundPort);
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);return res.end();}
  try{const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=path.resolve(root,'.'+(name==='/'?'/index.html':name));if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}const content=await readFile(file);res.writeHead(200,{'Content-Type':({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.csv':'text/csv','.log':'text/plain','.xml':'application/xml'})[path.extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'});res.end(req.method==='HEAD'?undefined:content);}catch{res.writeHead(404);res.end('Not found');}
});}
if(process.argv[1]&&path.resolve(process.argv[1])===path.join(import.meta.dirname,'server.mjs')){const port=Number(process.env.ECHO_PORT||4604);createServer(port).listen(port,'127.0.0.1',()=>console.log(`ECHO ready: http://127.0.0.1:${port}`));}
