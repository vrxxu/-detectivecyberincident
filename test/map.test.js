import {test} from "node:test";
import assert from 'node:assert/strict';
import {buildScenario} from '../shared/scenario.js';
import {SETTLEMENTS,MAP_CASES,MAP_KEYS,findRoute,ROADS,driveStep,canDrive,inWater,locate,TOWN_ROAD_SEGS} from '../shared/map.js';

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
test('W едет вперёд, S назад, A поворачивает влево, D вправо',()=>{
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
 const road=driveStep({x:63,y:35},[1,0],.1).d,off=driveStep({x:0,y:60},[1,0],.1).d;
 assert.ok(off<road);
});
test('въезд в посёлок определяется по расстоянию',()=>{
 const sur=SETTLEMENTS.find(s=>s.id==='sur'),bar=SETTLEMENTS.find(s=>s.id==='bar');assert.equal(locate(sur.x,sur.y).near,'sur');assert.equal(locate(bar.x+.5,bar.y+.5).near,'bar');
 const far=locate(70,60);assert.equal(far.near,null);assert.ok(far.nearest);
});

test('машина сталкивается с домами и деревьями, но дороги остаются проходимыми', async () => {
  const {hitsObstacle,canDrive,FACILITY_COLLIDERS,HOUSE_COLLIDERS,TREE_COLLIDERS} = await import('../shared/map.js');
  assert.ok(FACILITY_COLLIDERS.length > 0, 'у инфраструктурных объектов должны быть коллизии');
  assert.ok(HOUSE_COLLIDERS.length > 0 && TREE_COLLIDERS.length > 0, 'у домов и деревьев должны быть коллизии');
  for (const [x,y] of FACILITY_COLLIDERS) assert.ok(hitsObstacle(x,y), 'здание инфраструктуры должно быть твёрдым объектом');
  let obstacle = null;
  for (let x = 1; x < 100 && !obstacle; x += .2) {
    for (let y = 1; y < 70; y += .2) {
      if (hitsObstacle(x,y) && !canDrive(x,y)) { obstacle = [x,y]; break; }
    }
  }
  assert.ok(obstacle, 'должны существовать реальные зоны столкновения');
  for (const [a,b,via] of ROADS) {
    const A = SETTLEMENTS.find(s => s.id === a), B = SETTLEMENTS.find(s => s.id === b);
    const points = [[A.x,A.y], ...via, [B.x,B.y]];
    for (let i=1;i<points.length;i++) {
      const p=points[i-1],q=points[i];
      for (let j=0;j<=20;j++) {
        const t=j/20;
        assert.equal(canDrive(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t),true,`дорога ${a}-${b} должна быть проходимой`);
      }
    }
  }
});

test('все городские улицы имеют непрерывное проезжее покрытие',()=>{
 for(const [a,b] of TOWN_ROAD_SEGS){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
  for(let d=0;d<=len;d+=.45){const t=len?d/len:0;assert.equal(canDrive(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t),true,'городская улица не должна быть перекрыта препятствием');}
 }
});
