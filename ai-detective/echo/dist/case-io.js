// Pure import/normalization layer. Imported strings are data, never HTML or instructions.
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_EVENTS = 5000;
const ID = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$/;
function object(v, name) { if (!v || typeof v !== 'object' || Array.isArray(v)) throw Error(`${name} must be an object.`); return v; }
function text(v, name, max = 1000) { if (typeof v !== 'string' || !v.trim() || v.length > max) throw Error(`${name} must be nonempty text (maximum ${max} characters).`); return v; }
function id(v, name) { if (typeof v !== 'string' || !ID.test(v) || ['__proto__', 'constructor', 'prototype'].includes(v)) throw Error(`${name} must use letters, numbers, dots, hyphens or underscores (1–80 characters).`); return v; }
function timestamp(v, name) {
  if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(v) || !Number.isFinite(Date.parse(v))) throw Error(`${name} needs an ISO timestamp with a timezone, for example 2026-10-24T21:12:00Z.`);
  const [year, month, date, hour, minute, second] = v.slice(0, 19).split(/[-T:]/).map(Number);
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (month < 1 || month > 12 || date < 1 || date > days || hour > 23 || minute > 59 || second > 59) throw Error(`${name} contains an invalid calendar date or time.`);
  return new Date(v).toISOString();
}
export function normalizeCase(input) {
  object(input, 'Case file');
  if (input.schemaVersion !== undefined && input.schemaVersion !== 1) throw Error('Unsupported case format version. Expected schemaVersion 1.');
  const legacy = typeof input.case === 'string';
  const meta = legacy ? { id: input.case, title: input.case, fictional: input.fictional === true } : object(input.case, 'case');
  const caseMeta = { id: id(meta.id, 'Case ID'), title: text(meta.title, 'Case title', 160), description: typeof meta.description === 'string' ? meta.description.slice(0, 4000) : '', fictional: meta.fictional === true };
  if (!Array.isArray(input.events) || !input.events.length || input.events.length > MAX_EVENTS) throw Error(`A case must contain 1–${MAX_EVENTS} evidence records.`);
  const ids = new Set();
  const events = input.events.map((v, index) => {
    const row = `Record ${index + 1}`;
    object(v, row);
    const eventId = id(v.id, `${row} ID`);
    if (ids.has(eventId)) throw Error(`Duplicate event ID: ${eventId}. No records were imported.`);
    ids.add(eventId);
    if (!['system', 'network', 'file'].includes(v.layer)) throw Error(`${eventId}: layer must be system, network or file.`);
    if (!['low', 'medium', 'high'].includes(v.severity)) throw Error(`${eventId}: severity must be low, medium or high.`);
    const raw = text(v.raw, `${eventId} raw record`, 50000);
    const time = timestamp(v.timestamp ?? raw.match(/^\d{4}-\d\d-\d\dT\S+/)?.[0], `${eventId} timestamp`);
    const fields = {};
    if (v.fields !== undefined) { object(v.fields, `${eventId} fields`); for (const key of ['host','user','domain','sourceIp','destinationIp','process','sessionId','action','path','eventCode','status','bytes']) if (typeof v.fields[key] === 'string') fields[key] = v.fields[key].slice(0,500); }
    let provenance;
    if(v.provenance){const p=object(v.provenance,`${eventId} provenance`);if(!/^[a-f0-9]{64}$/.test(p.sha256||''))throw Error(`${eventId}: invalid source hash.`);provenance={filename:text(p.filename,'Source filename',300),sha256:p.sha256,line:Number.isInteger(p.line)&&p.line>0?p.line:1,parser:text(p.parser,'Source parser',80),originalTimestamp:typeof p.originalTimestamp==='string'?p.originalTimestamp.slice(0,200):'',timezone:typeof p.timezone==='string'?p.timezone.slice(0,30):'',year:String(p.year||'').slice(0,4),clockOffsetSeconds:Number(p.clockOffsetSeconds)||0,assumptions:Array.isArray(p.assumptions)?p.assumptions.filter(x=>typeof x==='string').slice(0,10).map(x=>x.slice(0,500)):[]};}
    return { id: eventId, timestamp: time, layer: v.layer, severity: v.severity, source: text(v.source, `${eventId} source`, 160), actor: text(v.actor, `${eventId} actor`, 160), entity: id(v.entity, `${eventId} entity`), title: text(v.title, `${eventId} title`, 300), description: typeof v.description === 'string' ? v.description.slice(0, 4000) : 'No additional description supplied.', raw, ...(Object.keys(fields).length?{fields}:{}), ...(provenance?{provenance}:{}) };
  }).sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
  const earliest = Date.parse(events[0].timestamp), latest = Date.parse(events.at(-1).timestamp);
  const start = input.timeline?.start ? Date.parse(timestamp(input.timeline.start, 'Timeline start')) : Math.floor(earliest / 60000) * 60000;
  const end = input.timeline?.end ? Date.parse(timestamp(input.timeline.end, 'Timeline end')) : Math.max(start + 60000, Math.ceil(latest / 60000) * 60000);
  if (start > earliest || end < latest || end <= start) throw Error('Timeline bounds must contain every evidence timestamp and end after the start.');
  for (const e of events) { e.minute = (Date.parse(e.timestamp) - start) / 60000; e.time = e.timestamp.slice(11, 19); }
  const needed = [...new Set(events.map(e => e.entity))];
  if (needed.length > 200) throw Error('Maximum 200 graph entities per case. Split this collection into smaller cases.');
  const supplied = input.entities ?? [];
  if (!Array.isArray(supplied) || supplied.length > 200) throw Error('entities must be an array of at most 200 items.');
  const entityMap = new Map();
  for (const n of supplied) { object(n, 'Entity'); const key = id(n.id, 'Entity ID'); if (entityMap.has(key)) throw Error(`Duplicate entity ID: ${key}.`); entityMap.set(key, { id: key, title: text(n.title, 'Entity title', 160), sub: typeof n.sub === 'string' ? n.sub.slice(0, 200) : '' }); }
  const entityIds = [...new Set([...needed, ...entityMap.keys()])];
  if (entityIds.length > 200) throw Error('Maximum 200 graph entities per case.');
  const entities = entityIds.map((key, index) => ({ ...(entityMap.get(key) || { id: key, title: key, sub: 'EVIDENCE ENTITY' }), x: 30 + (index % 4) * 190, y: 100 + Math.floor(index / 4) * 115 }));
  const links = input.links ?? [];
  if (!Array.isArray(links) || links.length > 10000) throw Error('links must be an array of at most 10000 relationships.');
  const linkIds = new Set();
  const cleanLinks = links.map((l, index) => {
    object(l, 'Relationship'); const key = id(l.id ?? `L-${index + 1}`, 'Relationship ID');
    if (linkIds.has(key)) throw Error(`Duplicate relationship ID: ${key}.`); linkIds.add(key);
    if (!ids.has(l.from) || !ids.has(l.to) || l.from === l.to) throw Error(`${key}: relationship must reference two different, existing event IDs.`);
    if (!['observed', 'proposed', 'accepted', 'rejected'].includes(l.status)) throw Error(`${key}: invalid relationship status.`);
    return { id: key, from: l.from, to: l.to, status: l.status, reason: text(l.reason, `${key} explanation`, 2000), ...(['correlation','manual','source'].includes(l.kind)?{kind:l.kind}:{}), ...(typeof l.decisionNote==='string'?{decisionNote:l.decisionNote.slice(0,2000)}:{}) };
  });
  let collectionPlan;
  if(input.collectionPlan !== undefined){object(input.collectionPlan,'Collection plan'); const names=input.collectionPlan.expectedSources; if(!Array.isArray(names)||names.length>32||names.some(n=>typeof n!=='string'||!n.trim()||n.length>120))throw Error('Expected sources must be up to 32 nonempty filenames.'); collectionPlan={expectedSources:[...new Set(names.map(n=>n.trim()))]};}
  const notes = {};
  if (input.notes !== undefined) { object(input.notes, 'notes'); for (const key of Object.keys(input.notes)) { if (!ids.has(key) || typeof input.notes[key] !== 'string' || input.notes[key].length > 10000) throw Error('Notes must contain existing event IDs and text of at most 10000 characters.'); notes[key] = input.notes[key]; } }
  return { schemaVersion: 1, case: caseMeta, timeline: { start: new Date(start).toISOString(), end: new Date(end).toISOString() }, events, entities, links: cleanLinks, notes, ...(collectionPlan?{collectionPlan}:{}) };
}
export function parseCSV(input) {
  const source = input.replace(/^\uFEFF/, '');
  const rows = []; let row = [], value = '', quoted = false, closed = false;
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (quoted) { if (c === '"') { if (source[i + 1] === '"') { value += '"'; i++; } else { quoted = false; closed = true; } } else value += c; continue; }
    if (c === '"') { if (value || closed) throw Error('Invalid CSV quote. Quote the entire field and double embedded quotes.'); quoted = true; }
    else if (c === ',' || c === '\n' || c === '\r') { row.push(value); value = ''; closed = false; if (c !== ',') { if (c === '\r' && source[i + 1] === '\n') i++; if (row.some(v => v !== '')) rows.push(row); row = []; } }
    else { if (closed) throw Error('Unexpected text after a closing CSV quote.'); value += c; }
  }
  if (quoted) throw Error('CSV has an unclosed quoted field.');
  row.push(value); if (row.some(v => v !== '')) rows.push(row);
  if (rows.length < 2) throw Error('CSV needs a header and at least one evidence record.');
  const headers = rows.shift().map(v => v.trim());
  const required = ['id', 'timestamp', 'layer', 'severity', 'source', 'actor', 'entity', 'title', 'raw'];
  if (new Set(headers).size !== headers.length) throw Error('CSV contains duplicate column names.');
  const missing = required.filter(h => !headers.includes(h));
  if (missing.length) throw Error(`CSV is missing columns: ${missing.join(', ')}.`);
  return rows.map((values, i) => { if (values.length !== headers.length) throw Error(`CSV row ${i + 2}: expected ${headers.length} columns, received ${values.length}.`); return Object.fromEntries(headers.map((h, j) => [h, values[j]])); });
}
export function parseImport(content, filename) {
  if (new TextEncoder().encode(content).length > MAX_FILE_BYTES) throw Error('File exceeds the 5 MB import limit.');
  if (/\.csv$/i.test(filename)) return { kind: 'evidence', events: parseCSV(content) };
  if (!/\.json$/i.test(filename)) throw Error('Choose an ECHO case JSON file or a normalized evidence CSV/JSON file.');
  let data; try { data = JSON.parse(content); } catch { throw Error('Invalid JSON. Check the file syntax and try again.'); }
  return Array.isArray(data) ? { kind: 'evidence', events: data } : { kind: 'case', data: normalizeCase(data) };
}
export function mergeEvidence(current, incoming, meta) {
  if (!Array.isArray(incoming) || !incoming.length) throw Error('Evidence file contains no records.');
  const merged = normalizeCase({ schemaVersion: 1, case: current?.case || meta, events: [...(current?.events || []), ...incoming], entities: current?.entities || [], links: current?.links || [], notes: current?.notes || {}, ...(current?.collectionPlan?{collectionPlan:current.collectionPlan}:{}) });
  if (!current) return merged;
  // Extend the existing window; do not shift its original start when new data arrives.
  return normalizeCase({ ...merged, timeline: { start: new Date(Math.min(Date.parse(current.timeline.start), Date.parse(merged.timeline.start))).toISOString(), end: new Date(Math.max(Date.parse(current.timeline.end), Date.parse(merged.timeline.end))).toISOString() } });
}
export function deepFreeze(value) { if (value && typeof value === 'object') { Object.freeze(value); Object.values(value).forEach(deepFreeze); } return value; }
