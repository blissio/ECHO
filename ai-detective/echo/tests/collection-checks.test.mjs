import {test} from 'node:test';import assert from 'node:assert/strict';
import {automaticCollectionMarkup} from '../dist/collection-checks.js';
test('absent-source alert appears independently of model output and source text is escaped',()=>{const esc=s=>String(s).replaceAll('<','&lt;');const html=automaticCollectionMarkup({totalRecords:20,sources:[{source:'present',records:20}],expectedSources:['present','<absent>']},esc);assert.match(html,/Declared source absent/);assert.match(html,/&lt;absent>/);assert.doesNotMatch(html,/<absent>/);assert.match(html,/independent of AI/);});
