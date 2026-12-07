import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildScenario} from '../shared/scenario.js';
import {SETTLEMENTS,MAP_CASES,MAP_KEYS,findRoute,ROADS} from '../shared/map.js';

test('у каждого дела на карте есть посёлок и собирается сценарий',()=>{
 const used=SETTLEMENTS.filter(s=>s.mission).map(s=>s.mission);
 assert.equal(new Set(used).size,used.length);
 for(const k of used){assert.ok(MAP_CASES[k],k);const C=buildScenario({...MAP_CASES[k]});assert.ok(C.techniques.length>3,k)}
 assert.deepEqual([...used].sort(),MAP_KEYS.filter(k=>used.includes(k)).sort());
});
test('до каждого посёлка можно доехать из Сургута',()=>{
 for(const s of SETTLEMENTS){const r=findRoute('sur',s.id);assert.ok(r,s.id);assert.ok(s.id==='sur'||r.km>0)}
 for(const [a,b] of ROADS)assert.ok(SETTLEMENTS.some(s=>s.id===a)&&SETTLEMENTS.some(s=>s.id===b));
});
