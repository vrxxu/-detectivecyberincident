import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CASES,DECISIONS,buildScenario,randomParams,sanitizeParams,PERSIST,VECTORS} from '../shared/scenario.js';
import {reducer,core,openSources} from '../shared/game.js';

function play(p,choice){
 let S=reducer(null,{type:'start',p});const C=buildScenario(p);
 const act=a=>{S=reducer(S,a);while(S.queue.length){const k=S.queue[0];S=reducer(S,{type:'decide',k,id:DECISIONS[k].opts[choice[+k[1]-1]].id});S=reducer(S,{type:'closeOverlay'})}};
 const logs=sid=>{const src=openSources(C,S).find(s=>s.id===sid);assert.ok(src,'журнал закрыт: '+sid);for(const r of src.rows)if(r.ev&&(!r.cond||r.cond(S)))act({type:'flag',sid,rid:r.id})};
 const run=line=>act({type:'run',line});
 logs('gate');run(`base64 -d ${C.home}/encoded.txt`);run('whois '+p.bad);run(`strings ${C.home}/${C.dropName}`);logs('edr');
 run('ssh '+C.srv);run(`strings ${C.sh}/${C.archName}`);run('exit');logs('srv');logs('net');
 assert.deepEqual(core(C).filter(k=>S.found[k]===undefined),[]);
 for(const [id,value] of Object.entries({...C.answers,c2:p.bad}))act({type:'answer',id,value});
 for(const t of C.techniques)act({type:'tech',t,on:true});
 act({type:'submit'});return S;
}
test('три дела проходятся на 100 баллов',()=>{for(const p of CASES){const S=play(p,[0,0,0]);assert.equal(S.result.score,100);assert.equal(S.result.ending[0],'Атака остановлена')}});
test('все ветки решений и случайные сценарии проходимы',()=>{
 for(let a=0;a<3;a++)for(let b=0;b<3;b++)for(let c=0;c<3;c++){for(const p of CASES)play(p,[a,b,c]);play(randomParams(),[a,b,c])}
});
test('редьюсер не меняет прежнее состояние',()=>{const a=reducer(null,{type:'start',p:CASES[0]}),copy=structuredClone(a);reducer(a,{type:'flag',sid:'gate',rid:'g3'});assert.deepEqual(a,copy)});
test('ложная отметка штрафуется один раз, закрытый журнал недоступен',()=>{
 let S=reducer(null,{type:'start',p:CASES[0]});for(let i=0;i<2;i++)S=reducer(S,{type:'flag',sid:'gate',rid:'g1'});
 S=reducer(S,{type:'flag',sid:'net',rid:'n5'});assert.equal(S.wrong,1);assert.deepEqual(S.found,{});
});
test('ответ ИИ приводится к допустимым значениям',()=>{
 for(const input of [null,{},{vector:'__proto__',persist:'toString'},{vector:'web',persist:'runkey',badSlug:'<script>',domainSlug:'x',title:'a'.repeat(500)}]){
  const p=sanitizeParams(input);assert.ok(Object.hasOwn(VECTORS,p.vector));assert.equal(PERSIST[p.persist].os,VECTORS[p.vector].os);
  assert.match(p.bad,/^[a-z0-9-]+\.example$/);assert.ok(p.title.length<=40);buildScenario(p);
 }
});
