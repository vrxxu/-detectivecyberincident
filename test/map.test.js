import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildScenario} from '../shared/scenario.js';
import {SETTLEMENTS,MAP_CASES,MAP_KEYS,findRoute,ROADS,driveStep,canDrive,inWater,locate} from '../shared/map.js';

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

test('все посёлки стоят на суше, а не в реке',()=>{
 for(const s of SETTLEMENTS){assert.ok(canDrive(s.x,s.y),s.id);assert.ok(!inWater(s.x,s.y),s.id)}
});
test('W едет вверх по экрану, S вниз, A влево, D вправо',()=>{
 const P=(x,y)=>[(x-y)*7.2,(x+y)*3.7],from={x:63,y:35},[x0,y0]=P(from.x,from.y);
 const at=d=>{const r=driveStep(from,d,.1);assert.ok(r.d>0);const[x,y]=P(r.x,r.y);return[x-x0,y-y0]};
 const w=at([0,-1]),s=at([0,1]),a=at([-1,0]),d=at([1,0]);
 assert.ok(w[1]<0&&Math.abs(w[0])<1e-6);assert.ok(s[1]>0&&Math.abs(s[0])<1e-6);
 assert.ok(a[0]<0&&Math.abs(a[1])<1e-6);assert.ok(d[0]>0&&Math.abs(d[1])<1e-6);
});
test('по диагонали скорость на экране та же, что по прямой',()=>{
 const P=(x,y)=>[(x-y)*7.2,(x+y)*3.7],a={x:63,y:35},[x0,y0]=P(a.x,a.y),len=d=>{const r=driveStep(a,d,.1),[x,y]=P(r.x,r.y);return Math.hypot(x-x0,y-y0)};
 assert.ok(Math.abs(len([1,-1])-len([1,0]))<1e-6);
});
test('машина не выезжает за край суши и не въезжает в реку',()=>{
 let p={x:63,y:35};
 for(let i=0;i<4000;i++){p=driveStep(p,[-1,-1],.05);assert.ok(canDrive(p.x,p.y))} // долго едем вверх-влево
 p={x:63,y:35};
 for(let i=0;i<4000;i++){p=driveStep(p,[1,1],.05);assert.ok(canDrive(p.x,p.y))}
 // от Сургута строго влево упираемся в Обь, если рядом нет дороги
 p={x:60,y:30};for(let i=0;i<600;i++){p=driveStep(p,[-1,0],.05);assert.ok(!inWater(p.x,p.y))}
});
test('по бездорожью едем медленнее, чем по дороге',()=>{
 const road=driveStep({x:63,y:35},[1,0],.1).d,off=driveStep({x:70,y:60},[1,0],.1).d;
 assert.ok(off<road);
});
test('въезд в посёлок определяется по расстоянию',()=>{
 assert.equal(locate(63,35).near,'sur');assert.equal(locate(53.5,21.5).near,'bar');
 const far=locate(70,60);assert.equal(far.near,null);assert.ok(far.nearest);
});
