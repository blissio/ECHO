// Format-specific extraction is separate from correlation and investigator analysis.
const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const unxml = s => s.replace(/&(?:lt|gt|amp|quot|apos);|&#(?:x[0-9a-f]+|\d+);/gi, v => ({'&lt;':'<','&gt;':'>','&amp;':'&','&quot;':'"','&apos;':"'"}[v] ?? String.fromCodePoint(parseInt(v.slice(2,-1).replace(/^x/i,''), /^&#x/i.test(v) ? 16 : 10))));
const tag = (s, name) => unxml(s.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, 'i'))?.[1] || '');
const attr = (s, name) => unxml(s.match(new RegExp(`\\b${name}=["']([^"']*)["']`, 'i'))?.[1] || '');
const clean = s => String(s ?? '').trim();
const meaningful = s => s && !['-','unknown','(unknown)','N/A','0.0.0.0','::','::1','127.0.0.1'].includes(s);
function canonicalIP(value){const v=clean(value);try{if(v.includes(':'))return new URL('http://['+v+']/').hostname.replace(/^\[|\]$/g,'');if(/^\d+\.\d+\.\d+\.\d+$/.test(v)&&v.split('.').every(p=>Number(p)<=255))return v.split('.').map(Number).join('.');}catch{}return '';}
export function parseDate(value, options = {}) {
  const original = clean(value); let v = original, assumptions = [];
  const classic = v.match(/^([A-Z][a-z]{2})\s+(\d{1,2})\s+(\d\d:\d\d:\d\d)$/);
  if (classic) {
    if (!/^\d{4}$/.test(String(options.year || ''))) throw Error('This syslog timestamp has no year. Enter the collection year.');
    const month = months.indexOf(classic[1]); if (month < 0) throw Error('Unknown syslog month.');
    v = `${options.year}-${String(month+1).padStart(2,'0')}-${classic[2].padStart(2,'0')}T${classic[3]}`;
    assumptions.push(`Year ${options.year} supplied by investigator; review year rollover.`);
  }
  const apache = v.match(/^(\d\d)\/([A-Z][a-z]{2})\/(\d{4}):(\d\d:\d\d:\d\d) ([+-]\d{4})$/);
  if (apache) { const month = months.indexOf(apache[2]); if (month < 0) throw Error('Unknown access-log month.'); v = `${apache[3]}-${String(month+1).padStart(2,'0')}-${apache[1]}T${apache[4]}${apache[5].slice(0,3)}:${apache[5].slice(3)}`; }
  v = v.replace(/^(\d{4}-\d\d-\d\d) /, '$1T');
  if (/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?$/.test(v)) {
    if (!/^[+-](?:0\d|1[0-4]):[0-5]\d$/.test(options.timezone || '')) throw Error('Timestamp has no timezone. Choose the source UTC offset before importing.');
    v += options.timezone; assumptions.push(`UTC offset ${options.timezone} supplied by investigator.`);
  }
  if (/^\d{10,16}$/.test(v)) { const n = Number(v); v = new Date(v.length > 13 ? n / 1000 : v.length < 13 ? n * 1000 : n).toISOString(); }
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(v) || !Number.isFinite(Date.parse(v))) throw Error('Unrecognized timestamp; use a supported parser or map the timestamp column.');
  const [year,month,date,hour,minute,second] = v.slice(0,19).split(/[-T:]/).map(Number);
  if (month < 1 || month > 12 || date < 1 || date > new Date(Date.UTC(year,month,0)).getUTCDate() || hour > 23 || minute > 59 || second > 59) throw Error('Invalid calendar timestamp.');
  const offset = Number(options.clockOffsetSeconds || 0); if (!Number.isFinite(offset) || Math.abs(offset) > 86400) throw Error('Clock correction must be within ±86400 seconds.');
  if (offset) assumptions.push(`Investigator clock correction: ${offset > 0 ? '+' : ''}${offset} seconds.`);
  return { timestamp: new Date(Date.parse(v) + offset * 1000).toISOString(), originalTimestamp: original, assumptions };
}
function winFields(raw) {
  const data = {};
  for (const match of raw.matchAll(/<Data\b([^>]*)>([\s\S]*?)<\/Data>/gi)) { const key = attr(match[1], 'Name'); if (key) data[key] = unxml(match[2]); }
  return data;
}
function windows(raw, options) {
  const system = tag(raw, 'System'), data = winFields(raw), code = tag(system, 'EventID'), channel = tag(system, 'Channel') || 'Windows Event Log';
  const time = attr(system.match(/<TimeCreated\b[^>]*\/?>/i)?.[0] || '', 'SystemTime');
  const user = data.TargetUserName || data.SubjectUserName || data.User || data.UserName || '';
  const host = options.host || tag(system, 'Computer');
  const fields = { host, user, domain: data.TargetDomainName || data.SubjectDomainName || '', sourceIp: data.IpAddress || data.SourceIp || '', destinationIp: data.DestinationIp || '', process: data.NewProcessName || data.ProcessName || data.Image || '', sessionId: data.TargetLogonId || data.SubjectLogonId || data.LogonId || '', path: data.ObjectName || data.TargetFilename || '', eventCode: code, action: code === '4625' ? 'logon_failed' : code === '4624' ? 'logon_success' : code === '4688' ? 'process_start' : 'event' };
  const names = {'4624':'Successful logon','4625':'Failed logon','4634':'Session logoff','4672':'Special privileges assigned','4688':'Process created','4663':'Object access','1102':'Audit log cleared','1':'Process event'};
  return { ...parseDate(time, options), fields, source: `${host || 'Unknown host'} / ${channel}`, actor: user || 'Unspecified identity', entity: host || channel, title: `${names[code] || 'Windows event'} (${code || 'unknown ID'})`, description: 'Parsed Windows source record. Interpret the event fields in context.', layer: fields.path ? 'file' : fields.destinationIp ? 'network' : 'system', severity: ['4625','1102'].includes(code) ? 'medium' : 'low' };
}
function syslog(raw, options) {
  const rfc = raw.match(/^(?:<\d+>\d?\s*)?(\d{4}-\d\d-\d\d[T ][\d:.]+(?:Z|[+-]\d\d:\d\d)?)\s+(\S+)\s+(.*)$/);
  const classic = raw.match(/^(?:<\d+>)?([A-Z][a-z]{2}\s+\d{1,2}\s+\d\d:\d\d:\d\d)\s+(\S+)\s+(.*)$/);
  const m = rfc || classic; if (!m) throw Error('Line is not RFC3164 or ISO/RFC5424-style syslog.');
  const host = options.host || m[2], message = m[3];
  const user = message.match(/(?:Accepted|Failed) \S+ for (?:invalid user )?(\S+)/)?.[1] || message.match(/session (?:opened|closed) for user (\S+)/)?.[1]?.replace(/\(.*$/, '') || message.match(/\buser[=:](\S+)/)?.[1] || '';
  const ip = message.match(/\bfrom ([\da-f:.]+)/i)?.[1] || message.match(/\bSRC=([^\s]+)/)?.[1] || '';
  const fields = { host, user, sourceIp: ip, destinationIp: message.match(/\bDST=([^\s]+)/)?.[1] || '', process: message.match(/^(\S+?)(?:\[\d+\])?:/)?.[1] || '', sessionId: message.match(/\bsession[=_ ](?:id[=:])?([\w.-]+)/i)?.[1] || '', action: /Failed |authentication failure/.test(message) ? 'logon_failed' : /Accepted /.test(message) ? 'logon_success' : /session opened/.test(message) ? 'session_open' : 'event' };
  return { ...parseDate(m[1], options), fields, source: `${host} / syslog`, actor: user || fields.process || 'Unspecified identity', entity: host, title: message.slice(0,200), description: 'Parsed syslog message. Missing fields remain unspecified.', layer: fields.destinationIp ? 'network' : 'system', severity: fields.action === 'logon_failed' ? 'medium' : 'low' };
}
function access(raw, options) {
  const m = raw.match(/^(\S+)\s+(\S+)\s+(\S+)\s+\[([^\]]+)\]\s+"([^"]*)"\s+(\d{3})\s+(\S+)(?:\s+.*)?$/);
  if (!m) throw Error('Line is not Common/Combined Apache or Nginx access format.');
  const host = options.host || '', user = m[3] === '-' ? '' : m[3], request = m[5].split(' '), status = m[6];
  return { ...parseDate(m[4], options), fields: { host, user, sourceIp: m[1], action: request[0] || 'HTTP', path: request[1] || '', status, bytes: m[7] === '-' ? '' : m[7] }, source: `${host || 'Unknown web server'} / HTTP access`, actor: user || m[1], entity: host || 'web-server-unidentified', title: `HTTP ${status} · ${m[5]}`.slice(0,300), description: 'Access-log request. A successful HTTP response does not establish intent or data theft.', layer: 'network', severity: Number(status) >= 400 ? 'medium' : 'low' };
}
function flat(input, prefix = '', output = {}) { for (const [key,value] of Object.entries(input || {})) { const name = prefix ? prefix + '.' + key : key; if (value && typeof value === 'object' && !Array.isArray(value)) flat(value,name,output); else output[name] = value; } return output; }
function structured(object, options) {
  const o = flat(object); const get = (...keys) => { for (const key of keys) if (o[key] !== undefined && o[key] !== null && o[key] !== '') return String(o[key]); return ''; };
  const map = options.mapping || {};
  const host = options.host || get(map.host,'host.name','host.hostname','hostname','host','Computer','computer','MachineName','_HOSTNAME');
  const fields = { host, user: get(map.user,'user.name','username','user','TargetUserName','EventData.TargetUserName','SubjectUserName','actor'), sourceIp: get(map.sourceIp,'source.ip','src_ip','srcip','sourceIp','IpAddress','EventData.IpAddress','remote_addr','clientip'), destinationIp: get(map.destinationIp,'destination.ip','dest_ip','dstip','destinationIp'), process: get('process.name','process.executable','process','ProcessName','EventData.NewProcessName','SYSLOG_IDENTIFIER'), sessionId: get('session.id','sessionId','LogonId','EventData.TargetLogonId'), action: get('event.action','action'), path: get('url.path','file.path','path'), eventCode: get('event.code','EventID','Id','id'), domain: get('user.domain','TargetDomainName','EventData.TargetDomainName') };
  const stamp = get(map.timestamp,'@timestamp','timestamp','time','TimeCreated.SystemTime','TimeCreated','System.TimeCreated.SystemTime','__REALTIME_TIMESTAMP','date');
  const message = get(map.message,'message','Message','MESSAGE','msg','title') || `Structured event ${fields.eventCode || ''}`;
  const severity = get('severity','log.level','level').toLowerCase();
  return { ...parseDate(stamp, options), fields, source: get('source','event.provider','ProviderName') || `${host || 'Unknown host'} / structured log`, actor: fields.user || 'Unspecified identity', entity: host || 'structured-unidentified', title: message.slice(0,300), description: 'Fields extracted from a structured source record.', layer: get('layer') || (fields.path ? 'file' : fields.destinationIp ? 'network' : 'system'), severity: /high|critical|fatal/.test(severity) ? 'high' : /warn|error|medium/.test(severity) ? 'medium' : 'low' };
}
export function csvRows(text) {
  const rows = []; let row = [], value = '', quoted = false, closed = false;
  for (let i=0; i<text.length; i++) { const c=text[i]; if (quoted) { if (c==='"') { if (text[i+1]==='"') { value+='"'; i++; } else {quoted=false;closed=true;} } else value+=c; continue; } if(c==='"'){if(value||closed)throw Error('Malformed CSV quotation.');quoted=true;} else if(c===','||c==='\n'||c==='\r'){row.push(value);value='';closed=false;if(c!==','){if(c==='\r'&&text[i+1]==='\n')i++;if(row.some(Boolean))rows.push(row);row=[];}}else{if(closed)throw Error('Malformed CSV quotation.');value+=c;} }
  if(quoted)throw Error('Unclosed CSV quote.');row.push(value);if(row.some(Boolean))rows.push(row);if(rows.length<2)throw Error('CSV needs a header and data rows.');
  const headers=rows.shift().map(h=>h.replace(/^\uFEFF/,'').trim());if(new Set(headers).size!==headers.length)throw Error('Duplicate CSV column name.');return {headers,rows:rows.map((values,i)=>{if(values.length!==headers.length)throw Error(`CSV row ${i+2} has the wrong number of columns.`);return {object:Object.fromEntries(headers.map((h,j)=>[h,values[j]])),raw:values.map(v=>'"'+v.replaceAll('"','""')+'"').join(','),line:i+2};})};
}
export function detectFormat(text, filename = '') {
  const first = text.trimStart();
  if (/^<\??(?:xml|Events?|Event\b)/i.test(first) || /<Event\s+xmlns=/.test(first)) return 'windows-xml';
  if (/^[\[{]/.test(first)) return 'json';
  if (/\.csv$/i.test(filename)) return 'csv';
  if (/^\S+ \S+ \S+ \[\d\d\/[A-Z][a-z]{2}\//.test(first)) return 'web-access';
  if (/^(?:<\d+>\d?\s*)?(?:[A-Z][a-z]{2}\s+\d|\d{4}-\d\d-\d\d[T ])/.test(first)) return 'syslog';
  return 'unknown';
}
async function digest(text) { const bytes = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)); return [...new Uint8Array(bytes)].map(v=>v.toString(16).padStart(2,'0')).join(''); }
export async function parseLogFile(text, filename, options = {}) {
  const parser = !options.parser || options.parser === 'auto' ? detectFormat(text,filename) : options.parser;
  if (parser === 'unknown') throw Error(`${filename}: format not recognized. Choose a parser or use CSV field mapping.`);
  if (/<!DOCTYPE|<!ENTITY/i.test(text) && parser==='windows-xml') throw Error('XML document types and entity declarations are not supported.');
  const sha256 = options.sourceSha256 || await digest(text), rejected=[], events=[]; let records=[];
  if(parser==='windows-xml'){records=[...text.matchAll(/<Event(?:\s[^>]*)?>[\s\S]*?<\/Event>/gi)].map((m,i)=>({raw:m[0],line:text.slice(0,m.index).split('\n').length,object:null,index:i+1}));if(!records.length)throw Error('No Windows Event XML records found. Export using Event Viewer XML or choose the correct parser.');}
  else if(parser==='csv')records=csvRows(text).rows;
  else if(parser==='json'){try{const parsed=JSON.parse(text);const list=Array.isArray(parsed)?parsed:Array.isArray(parsed.events)?parsed.events:[parsed];records=list.map((object,i)=>({object,raw:JSON.stringify(object),line:i+1}));}catch{records=text.split(/\r?\n/).map((raw,i)=>({raw,line:i+1})).filter(r=>r.raw.trim());}}
  else records=text.split(/\r?\n/).map((raw,i)=>({raw,line:i+1})).filter(r=>r.raw.trim());
  if(records.length>5000)throw Error('Maximum 5000 records per import batch. Split the source file.');
  for (const [index,record] of records.entries()) {
    try {
      const object = parser==='json' ? record.object ?? JSON.parse(record.raw) : record.object;
      let parsed;
      if (object && typeof object==='object' && object.id && object.timestamp && object.raw && object.entity && ['system','network','file'].includes(object.layer)) {
        parsed={...object,...parseDate(object.timestamp,options),fields:object.fields||{},entity:options.host||object.entity,source:object.source||filename};
      } else parsed = parser==='windows-xml'?windows(record.raw,options):parser==='syslog'?syslog(record.raw,options):parser==='web-access'?access(record.raw,options):structured(object,options);
      const fields=Object.fromEntries(Object.entries(parsed.fields||{}).map(([k,v])=>[k,k==='sourceIp'||k==='destinationIp'?canonicalIP(v):clean(v).slice(0,500)]).filter(([,v])=>meaningful(v)));
      if(options.host)fields.host=clean(options.host).slice(0,500);
      const entity=String(parsed.entity||filename).replace(/[^A-Za-z0-9_.-]/g,'_').slice(0,70)||'unknown-host';
      events.push({...parsed,id:`F-${sha256.slice(0,16)}-${index+1}`,entity,raw:object?.raw&&object?.timestamp?String(object.raw):record.raw,fields,provenance:{filename,sha256,line:record.line,parser,originalTimestamp:parsed.originalTimestamp,timezone:options.timezone||'',year:String(options.year||''),clockOffsetSeconds:Number(options.clockOffsetSeconds||0),assumptions:parsed.assumptions||[]}});
    } catch(error) { rejected.push({filename,line:record.line,reason:error.message,raw:record.raw}); }
  }
  return {filename,parser,sha256,events,rejected,total:records.length,warnings:parser==='csv'?['CSV raw records are canonical re-serializations; use the retained source file for exact CSV bytes.']:parser==='json'?['JSON objects may be re-serialized; source SHA-256 identifies the original file.']:[]};
}
