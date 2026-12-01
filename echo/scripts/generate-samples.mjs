import { mkdir, writeFile } from 'node:fs/promises';
import { events, entities, initialLinks } from '../dist/data.js';
import { normalizeCase } from '../dist/case-io.js';
const root = new URL('../dist/samples/', import.meta.url);
await mkdir(root, { recursive: true });
const sample = normalizeCase({ schemaVersion: 1, case: { id: 'NF-2026-014', title: 'Operation Nightfall', description: 'Aster Research suspects an employee account was compromised. Reconstruct after-hours file access, distinguish approved maintenance from suspicious activity, and identify what the evidence cannot prove.', fictional: true }, timeline: { start: '2026-10-24T21:00:00Z', end: '2026-10-24T21:40:00Z' }, events, entities, links: initialLinks, notes: {} });
await writeFile(new URL('operation-nightfall.echo.json', root), JSON.stringify(sample, null, 2) + '\n');
const fields = ['id','timestamp','layer','severity','source','actor','entity','title','description','raw'];
function csv(records) { const quote = v => '"' + String(v ?? '').replaceAll('"', '""') + '"'; return fields.join(',') + '\r\n' + records.map(e => fields.map(f => quote(e[f])).join(',')).join('\r\n') + '\r\n'; }
await writeFile(new URL('nightfall-evidence.csv', root), csv(sample.events));
await writeFile(new URL('nightfall-follow-up.csv', root), csv([{ id: 'E-013', timestamp: '2026-10-24T21:44:00Z', layer: 'system', severity: 'medium', source: 'Endpoint sensor', actor: 'sensor-agent', entity: 'workstation', title: 'Sensor backfill recovery fails', description: 'The recovered endpoint diagnostic confirms no process telemetry could be recovered for 21:29–21:34. The outbound transfer remains unattributed.', raw: '2026-10-24T21:44:00Z sensor=WS-23 action=backfill interval=21:29-21:34 recovered_records=0 result=unavailable' }]));
console.log('Generated Nightfall case, evidence CSV, and follow-up CSV.');
