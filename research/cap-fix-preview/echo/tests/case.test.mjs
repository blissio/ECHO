import {test} from 'node:test';
import assert from 'node:assert/strict';
import {events,initialLinks,entities} from '../dist/data.js';
test('source evidence has unique IDs, ordered times and valid entities',()=>{assert.equal(new Set(events.map(e=>e.id)).size,events.length);for(let i=0;i<events.length;i++){const e=events[i];assert.ok(entities.some(n=>n.id===e.entity));assert.ok(e.raw.includes(e.time));if(i)assert.ok(e.minute>=events[i-1].minute)}assert.equal(new Set(events.map(e=>e.layer)).size,3)});
test('every relationship cites existing evidence and carries a rationale',()=>{for(const l of initialLinks){assert.ok(events.some(e=>e.id===l.from));assert.ok(events.some(e=>e.id===l.to));assert.ok(l.reason.length>20)}});
test('maintenance and exfiltration remain distinct from attack facts',()=>{assert.equal(initialLinks.find(l=>l.id==='L4').status,'proposed');assert.equal(initialLinks.find(l=>l.id==='L6').status,'proposed');assert.match(events.find(e=>e.id==='E-007').raw,/approved=true/);assert.match(events.find(e=>e.id==='E-010').raw,/process=unknown payload=unavailable/);assert.match(events.find(e=>e.id==='E-009').raw,/end=21:34:00/)});
