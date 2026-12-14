import test from 'node:test';
import assert from 'node:assert/strict';
import {newCar,stepCar,CAR,collideCircle} from '../client/src/game3d/physics.js';
import {getWorld} from '../client/src/game3d/world.js';
import {SETTLEMENTS} from '../shared/map.js';

const openWorld={
 onRoad:()=>true,onBridge:()=>true,river:[],
 land:[[-1000,-1000],[1000,-1000],[1000,1000],[-1000,1000]],
 obsGrid:{each(){}}
};

test('3D-машина разгоняется плавно и достигает повышенной скорости шоссе',()=>{
 const car=newCar(0,0,0);
 for(let i=0;i<240;i++)stepCar(car,{up:true},1/60,openWorld);
 assert.ok(Math.hypot(car.vx,car.vz)<=CAR.maxRoad+0.8);
 assert.ok(Math.hypot(car.vx,car.vz)>11.5);
});

test('резкий поворот на скорости создаёт боковое скольжение',()=>{
 const car=newCar(0,0,0);
 for(let i=0;i<180;i++)stepCar(car,{up:true},1/60,openWorld);
 for(let i=0;i<100;i++)stepCar(car,{up:true,right:true},1/60,openWorld);
 assert.ok(car.drift>1.5,`ожидался занос, получено ${car.drift}`);
});

test('машина останавливается перед габаритом здания, а не проходит сквозь него',()=>{
 const box={k:1,x:0,z:0,hw:3,hd:3,c:1,s:0,h:12};
 const world={...openWorld,obsGrid:{each(_x0,_z0,_x1,_z1,fn){fn(box)}}};
 const car=newCar(0,-12,0);
 for(let i=0;i<360;i++)stepCar(car,{up:true},1/60,world);
 assert.ok(car.z < -5.1,`машина пересекла стену: z=${car.z}`);
 assert.ok(car.z > -7.5,`машина неестественно отлетела: z=${car.z}`);
});

test('мост пропускает весь габарит машины над рекой, а за его пределами река остаётся препятствием',()=>{
 const world={
  ...openWorld,
  river:[[-40,0],[40,0]],
  onBridge:(x,z)=>Math.abs(z)<5.8&&Math.abs(x)<40,
 };
 const hit={nx:0,nz:0,t:{nx:0,nz:0}};
 // Боковая/угловая точка кузова может выступать за ось моста:
 // пока центр автомобиля на настиле, её не должна останавливать вода.
 assert.equal(collideCircle(world,0,1.5,CAR.radius,hit,{x:0,z:0}),0);
 assert.ok(collideCircle(world,0,10,CAR.radius,hit,{x:0,z:10})>0);
});


test('начальная позиция автомобиля выбирается на реальном дорожном сегменте',()=>{
 const W=getWorld(),start=SETTLEMENTS[0],road=W.nearestRoad(start.x*22,start.y*22,900);
 assert.ok(road,'рядом с точкой старта должна находиться дорога');
 assert.ok(W.onRoad(road.x,road.z),`точка спавна не на дороге: ${road.x}, ${road.z}`);
 assert.ok(road.distance<100,`слишком далеко от старта: ${road.distance}`);
});
