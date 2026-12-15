// Рантайм игры: рендер, цикл, камера, ввод, миникарта и эффекты.
// mode 'play' — игрок за рулём; 'demo' — машина сама катается по городу (для главной страницы).
import * as THREE from '../vendor/three/three.module.js';
import {getWorld} from './world.js';
import {newCar,stepCar,CAR} from './physics.js';
import {buildScene} from './scene.js';

const KEYS={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'right',ArrowLeft:'left',KeyD:'left',ArrowRight:'right'};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const STATE_COLOR={threat:'#ff5a52',ok:'#46d392',part:'#46d392',lock:'#7d8790',hub:'#5bc0de',quiet:'#7d8790'};

export function createGame(o){
 const W=getWorld(),demo=o.mode==='demo',external=o.mode==='external';
 const renderer=new THREE.WebGLRenderer({antialias:!demo,powerPreference:'high-performance',stencil:false,depth:true,precision:'highp'});
 const pixelCap=demo?1.25:1.75;
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,pixelCap));
 renderer.shadowMap.enabled=!external;renderer.shadowMap.type=THREE.PCFShadowMap;
 renderer.domElement.className='g3d-canvas';o.container.appendChild(renderer.domElement);
 const camera=new THREE.PerspectiveCamera(demo?36:42,1,4,3200);
 const {scene,refs}=buildScene(W,{night:o.night,shadow:external?512:(demo?1024:1536),shadows:!external});
 const hub=W.goals.sur;

 // ----- состояние -----
 const st=o.state||{x:hub.x-30,z:hub.z,h:Math.PI/2};
 // В режиме карты стартуем строго на ближайшем дорожном сегменте, а не в центре посёлка/на здании.
 const spawnRoad=external?W.nearestRoad(st.x,st.z):null;
 let spawnHeading=st.h;
 if(spawnRoad){spawnHeading=spawnRoad.ang;const delta=Math.atan2(Math.sin(spawnHeading-st.h),Math.cos(spawnHeading-st.h));if(Math.abs(delta)>Math.PI/2)spawnHeading+=Math.PI;}
 const car=newCar(spawnRoad?.x??st.x,spawnRoad?.z??st.z,spawnHeading);
 const keys=new Set(),pad={};
 let states={},target=o.target||null,night=!!o.night,run=true,visible=true,raf=0,last=performance.now(),time=0;
 const renderInterval=0;let lastMarkerAnimation=0;let lastRender=last,cameraCheckAt=0,cachedSafeDistance=Infinity;
 let near=null,km=0,flushAt=0,hudAt=0,shake=0,camX=car.x,camZ=car.z,zoom=1,prevU=0,mmAt=0,physicsAccumulator=0;
 const cameraOrigin=new THREE.Vector3(),cameraDir=new THREE.Vector3();

 // ----- пыль и дым из-под колёс -----
 const puffTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,30);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
 const puffs=[];for(let i=0;i<28;i++){const m=new THREE.SpriteMaterial({map:puffTex,transparent:true,depthWrite:false,opacity:0,color:0xe8e2d0,fog:true}),s=new THREE.Sprite(m);s.visible=false;scene.add(s);puffs.push({s,m,life:0,max:1,vx:0,vz:0})}
 let pi=0;const puff=(x,z,vx,vz,big)=>{const p=puffs[pi=(pi+1)%puffs.length];p.s.visible=true;p.s.position.set(x,.8,z);p.life=p.max=big?1.1:.75;p.vx=vx;p.vz=vz;p.big=big?1:0;p.m.color.setHex(refs.night?0x6a7686:0xe8e2d0)};

 // ----- миникарта -----
 const mm=o.minimap,MW=220,MH=154,MS=MW/(W.bounds.x1-W.bounds.x0);
 let mmStatic=null,mctx=null;
 if(mm){
  const dpr=Math.min(2,window.devicePixelRatio||1);mm.width=MW*dpr;mm.height=MH*dpr;mctx=mm.getContext('2d');
  mmStatic=document.createElement('canvas');mmStatic.width=mm.width;mmStatic.height=mm.height;const c=mmStatic.getContext('2d');c.scale(dpr,dpr);
  const X=x=>(x-W.bounds.x0)*MS,Z=z=>(z-W.bounds.z0)*MS;
  c.fillStyle='#16384f';c.fillRect(0,0,MW,MH);
  c.beginPath();W.land.forEach(([x,z],i)=>i?c.lineTo(X(x),Z(z)):c.moveTo(X(x),Z(z)));c.closePath();c.fillStyle='#3b6b45';c.fill();
  c.strokeStyle='#4f93c9';c.lineWidth=3.2;c.lineJoin='round';c.beginPath();W.river.forEach(([x,z],i)=>i?c.lineTo(X(x),Z(z)):c.moveTo(X(x),Z(z)));c.stroke();
  c.strokeStyle='#cfd6dc';c.lineWidth=1.1;for(const h of W.hw){c.beginPath();h.pts.forEach(([x,z],i)=>i?c.lineTo(X(x),Z(z)):c.moveTo(X(x),Z(z)));c.stroke()}
  c.fillStyle='#8f9aa3';for(const t of W.towns)c.fillRect(X(t.x0),Z(t.z0),Math.max(3,t.w*MS),Math.max(3,t.h*MS));
 }
 const drawMini=()=>{
  if(!mctx)return;const dpr=mm.width/MW;mctx.setTransform(1,0,0,1,0,0);mctx.drawImage(mmStatic,0,0);mctx.scale(dpr,dpr);
  const X=x=>(x-W.bounds.x0)*MS,Z=z=>(z-W.bounds.z0)*MS;
  for(const g of Object.values(W.goals)){const s=states[g.id]||{st:'quiet'};mctx.fillStyle=STATE_COLOR[s.st]||'#888';mctx.beginPath();mctx.arc(X(g.x),Z(g.z),g.id===target?4.4:3,0,7);mctx.fill();if(g.id===target){mctx.strokeStyle='#fff';mctx.lineWidth=1.4;mctx.beginPath();mctx.arc(X(g.x),Z(g.z),7,0,7);mctx.stroke()}}
  mctx.save();mctx.translate(X(car.x),Z(car.z));mctx.rotate(Math.PI-car.h);mctx.fillStyle='#f0a41b';mctx.strokeStyle='#10181f';mctx.lineWidth=1.3;mctx.beginPath();mctx.moveTo(0,-6);mctx.lineTo(4.2,5);mctx.lineTo(0,2.8);mctx.lineTo(-4.2,5);mctx.closePath();mctx.fill();mctx.stroke();mctx.restore();
 };

 // ----- ввод -----
 const input=()=>{const i={};for(const k of keys){const a=KEYS[k];if(a)i[a]=true}for(const k in pad)if(pad[k])i[k]=true;return i};
 const typing=e=>/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)||e.target?.isContentEditable;
 const down=e=>{
  if(demo||e.ctrlKey||e.metaKey||e.altKey||typing(e))return;
  if(KEYS[e.code]){e.preventDefault();keys.add(e.code);return}
  if(e.repeat)return;
  if(e.code==='KeyE'||(e.code==='Enter'&&document.activeElement===document.body))o.onEnter?.();
  else if(e.code==='KeyR')api.reset();
  else if(e.code==='KeyH')api.home();
  else if(e.code==='KeyN')api.setNight(!night);
 };
 const up=e=>{keys.delete(e.code)};
 const blur=()=>keys.clear();
 if(!demo&&!external){window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur)}

 // ----- размер -----
 const resize=()=>{const w=o.container.clientWidth||800,h=o.container.clientHeight||500;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()};
 const ro=new ResizeObserver(resize);ro.observe(o.container);resize();
 let io=null;if(demo&&'IntersectionObserver'in window){io=new IntersectionObserver(es=>{visible=es[0].isIntersecting});io.observe(o.container)}

 // ----- автопилот демо: круг по кольцевой улице города -----
 const dt0=W.towns.find(t=>t.id===(o.demoTown||'sur')),loop=(()=>{
  const t=dt0,a=t.x0+STREET5,b=t.x1-STREET5,c=t.z0+STREET5,d=t.z1-STREET5,r=18;
  return[[a+r,c],[b-r,c],[b,c+r],[b,d-r],[b-r,d],[a+r,d],[a,d-r],[a,c+r]];
 })();
 let li=0;
 if(demo){car.x=loop[0][0]+10;car.z=loop[0][1];car.h=Math.PI/2}

 const dust=(dt)=>{
  const sp=Math.hypot(car.vx,car.vz);
  if(car.drift>.85&&sp>5&&Math.random()<dt*(18+car.drift*7)){
   const back=[car.x-Math.sin(car.h)*1.55,car.z-Math.cos(car.h)*1.55];
   const side=(Math.random()<.5?-.68:.68)+(Math.random()-.5)*.22;
   puff(back[0]+Math.cos(car.h)*side,back[1]-Math.sin(car.h)*side,-car.vx*.055+(Math.random()-.5)*1.1,-car.vz*.055+(Math.random()-.5)*1.1,false);
  }
  if(!external&&(!car.road&&sp>6||car.impact>6)&&Math.random()<dt*24){
   const back=[car.x-Math.sin(car.h)*2,car.z-Math.cos(car.h)*2],side=(Math.random()-.5)*1.6;
   puff(back[0]+Math.cos(car.h)*side,back[1]-Math.sin(car.h)*side,-car.vx*.1+(Math.random()-.5)*2,-car.vz*.1+(Math.random()-.5)*2,car.impact>6);
  }
  for(const p of puffs){if(p.life<=0)continue;p.life-=dt;const k=1-p.life/p.max;
   if(p.life<=0){p.s.visible=false;continue}
   p.s.position.x+=p.vx*dt;p.s.position.z+=p.vz*dt;p.s.position.y+=dt*1.2;p.s.scale.setScalar(2+k*(p.big?7:4));p.m.opacity=(1-k)*(p.big?.6:.42)}
 };

 const tmp=new THREE.Vector3();
 const frame=(now)=>{
  raf=requestAnimationFrame(frame);
  if(!run||!visible||document.hidden){last=now;lastRender=now;return;}
  if(renderInterval&&now-lastRender<renderInterval)return;
  lastRender=now;
  const dt=Math.min(.05,(now-last)/1000);last=now;if(dt<=0)return;time+=dt;
  // управление
  let inp=external?{}:input();
  if(demo){
   const p=loop[li],dx=p[0]-car.x,dz=p[1]-car.z;if(Math.hypot(dx,dz)<12)li=(li+1)%loop.length;
   const want=Math.atan2(dx,dz);let e=want-car.h;e=Math.atan2(Math.sin(e),Math.cos(e));
   inp={up:Math.hypot(car.vx,car.vz)<13,left:e>.07,right:e<-.07};
  }
  const x0=car.x,z0=car.z;
  if(!external){
   // Симуляция идёт с постоянным шагом 60 Гц независимо от частоты кадров.
   // Это убирает рывки скорости и разную реакцию управления на слабых/сильных ПК.
   physicsAccumulator=Math.min(physicsAccumulator+dt,.1);
   const fixedStep=1/60;
   while(physicsAccumulator>=fixedStep){
    stepCar(car,inp,fixedStep,W);
    physicsAccumulator-=fixedStep;
   }
  }
  const moved=Math.hypot(car.x-x0,car.z-z0);
  if(!demo){
   km+=moved;if(now-flushAt>500&&km>=100){const n=Math.floor(km/100);km-=n*100;flushAt=now;o.onKm?.(n/10)}
   if(car.impact>4)shake=Math.min(1.4,shake+car.impact*.06);
   // цель рядом
   let n=null,bd=1e9;for(const g of Object.values(W.goals)){const d=Math.hypot(car.x-g.x,car.z-g.z);if(d<g.r&&d<bd){bd=d;n=g.id}}
   near=n;
  }
  // меш машины
  const c=refs.car,sp=Math.abs(car.u);
  c.position.set(car.x,0,car.z);c.rotation.y=car.h;c.rotation.z=-car.steer*clamp(sp/40,0,1)*.11*(car.u>=0?1:-1)-clamp(car.w*.022,-.19,.19);c.rotation.x=clamp((prevU-car.u)*.004,-.06,.06);prevU=car.u;
  c.wheels.forEach((w,i)=>{w.rotation.order='YXZ';if(i<2)w.rotation.y=car.steer*.42;w.rotation.x+=car.u*dt/.5});
  dust(dt);if(!external||now-lastMarkerAnimation>100){refs.animate(time,target);lastMarkerAnimation=now;}
  // камера
  if(demo){
   const t=dt0,a=time*.075,R=Math.max(t.w,t.h)*.62;
   camera.position.set(t.cx+Math.sin(a)*R,R*.72,t.cz+Math.cos(a)*R);camera.lookAt(t.cx,0,t.cz+6);
  }else{
   const f=clamp(sp/CAR.maxRoad,0,1),k=1-Math.exp(-dt*4.2);
   const lx=car.x+clamp(car.vx*.38,-16,16),lz=car.z+clamp(car.vz*.38,-12,16);
   camX+=(lx-camX)*k;camZ+=(lz-camZ)*k;zoom+=((1+f*.34)-zoom)*(1-Math.exp(-dt*2));
   shake*=Math.exp(-dt*6);const sx=(Math.random()-.5)*shake,sz=(Math.random()-.5)*shake;
   const lookX=camX+sx,lookZ=camZ-3+sz;
   const followX=lookX-Math.sin(car.h)*30*zoom+sx;
   const followZ=camZ-Math.cos(car.h)*30*zoom+sz;
   camera.position.set(followX,32*zoom,followZ);
   // Не позволяем камере проходить сквозь фасады: статическая геометрия
   // кварталов проверяется лучом от машины к желаемой позиции камеры.
   cameraOrigin.set(lookX,2.2,lookZ);
   cameraDir.subVectors(camera.position,cameraOrigin);
   const cameraLength=cameraDir.length();cameraDir.normalize();
   if(now-cameraCheckAt>(external?520:110)){
    cameraCheckAt=now;cachedSafeDistance=cameraLength;
    for(let d=4;d<cameraLength-2;d+=3.5){
     const px=cameraOrigin.x+cameraDir.x*d,py=cameraOrigin.y+cameraDir.y*d,pz=cameraOrigin.z+cameraDir.z*d;
     let blocked=false;
     W.obsGrid.each(px-3,pz-3,px+3,pz+3,o=>{
      if(blocked||!o.h||py>o.h+1)return;
      const dx=px-o.x,dz=pz-o.z,lx=dx*o.c+dz*o.s,lz=-dx*o.s+dz*o.c;
      if(Math.abs(lx)<o.hw+.8&&Math.abs(lz)<o.hd+.8)blocked=true;
     });
     if(blocked){cachedSafeDistance=Math.max(8,d-3.2);break;}
    }
   }
   const safeDistance=Math.min(cameraLength,cachedSafeDistance);
   if(safeDistance<cameraLength)camera.position.copy(cameraOrigin).addScaledVector(cameraDir,safeDistance);
   camera.lookAt(lookX+Math.sin(car.h)*8,1.5,lookZ+Math.cos(car.h)*8);
  }
  refs.sun.position.set(camera.position.x-70,120,camera.position.z+40);refs.sun.target.position.set(camera.position.x-(demo?0:0),0,camera.position.z-(demo?60:30));
  if(demo){refs.sun.target.position.set(dt0.cx,0,dt0.cz);refs.sun.position.set(dt0.cx-90,150,dt0.cz+60)}
  // указатель на цель за краем экрана
  if(o.arrow&&!demo){
   const g=target&&W.goals[target];
   if(g){
    tmp.set(g.x,6,g.z).project(camera);
    const behind=tmp.z>1,x=behind?-tmp.x:tmp.x,y=behind?-tmp.y:tmp.y;
    // Указатель остаётся видимым и наводится прямо на маркер,
    // а за пределами экрана прижимается к ближайшему краю.
    const inside=!behind&&Math.abs(x)<.82&&Math.abs(y)<.72;
    const ax=inside?x:clamp(x,-.86,.86),ay=inside?clamp(y+.12,-.78,.78):clamp(y,-.78,.78);
    o.arrow.style.display='flex';
    o.arrow.style.left=((ax+1)/2*100)+'%';o.arrow.style.top=((1-ay)/2*100)+'%';
    o.arrow.style.setProperty('--rot',(inside?Math.PI:Math.atan2(x,y))+'rad');
    o.arrow.dataset.d=fmt(Math.hypot(car.x-g.x,car.z-g.z));
   }else o.arrow.style.display='none';
  }
  renderer.render(scene,camera);
  if(now-mmAt>60){mmAt=now;drawMini()}
  if(!demo&&now-hudAt>100){hudAt=now;const g=target&&W.goals[target];o.onHud?.({speed:Math.round(sp*3.6),near,dist:g?Math.hypot(car.x-g.x,car.z-g.z):null,night,drift:car.drift>1.5,road:car.road})}
 };
 const fmt=d=>d>=1000?(d/1000).toFixed(1).replace('.',',')+' км':Math.round(d/10)*10+' м';

 const api={
  W,
  setStates(s){states=s;refs.setStates(s)},
  setTarget(id){target=id},
  setPosition(x,z,h){
   // Every map teleport/spawn is snapped onto the nearest drivable road segment.
   const road=W.nearestRoad(x,z,900);
   if(road){let a=road.ang;if(typeof h==='number'){const d=Math.atan2(Math.sin(a-h),Math.cos(a-h));if(Math.abs(d)>Math.PI/2)a+=Math.PI;}car.x=road.x;car.z=road.z;car.h=a;}else{car.x=x;car.z=z;if(typeof h==='number')car.h=h;}
   car.vx=car.vz=car.u=car.w=0;car.steer=0;car.drift=0;camX=car.x;camZ=car.z;
   return{x:car.x/22,y:car.z/22,heading:Math.PI-car.h};
  },
  drive(inp,dt){if(!external)return null;stepCar(car,inp,dt,W);return{x:car.x/22,y:car.z/22,heading:Math.PI-car.h,speed:Math.hypot(car.vx,car.vz),drift:car.drift}},
  speed(){return Math.hypot(car.vx,car.vz)},
  canMoveMap(x,y){
   const px=x*22,pz=y*22,r=2.15;let blocked=false;
   W.obsGrid.each(px-r-4,pz-r-4,px+r+4,pz+r+4,o=>{
    if(blocked||!o.h)return;
    if(o.k===0){if(Math.hypot(px-o.x,pz-o.z)<r+o.r)blocked=true;return;}
    const dx=px-o.x,dz=pz-o.z,lx=dx*o.c+dz*o.s,lz=-dx*o.s+dz*o.c;
    const cx=clamp(lx,-o.hw,o.hw),cz=clamp(lz,-o.hd,o.hd);
    if(Math.hypot(lx-cx,lz-cz)<r)blocked=true;
   });
   return !blocked;
  },
  nearestFreeMap(x,y){
   if(api.canMoveMap(x,y))return{x,y};
   for(let r=.25;r<=8;r+=.25)for(let a=0;a<Math.PI*2;a+=Math.PI/12){const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;if(api.canMoveMap(px,py))return{x:px,y:py};}
   return null;
  },
  setNight(n){night=!!n;refs.setNight(night);o.onNight?.(night)},
  press(k,on){if(on)pad[k]=true;else delete pad[k]},
  near:()=>near,
  speed:()=>Math.hypot(car.vx,car.vz),
  nearGoal(id){const g=W.goals[id];return !!g&&Math.hypot(car.x-g.x,car.z-g.z)<g.r;},
  goalPosition(id){const g=W.goals[id];return g?{x:g.x/22,y:g.z/22}:null;},
  state:()=>({x:car.x,z:car.z,h:car.h}),
  // вернуть машину на ближайшую дорогу, повернув вдоль неё
  reset(){const r=W.nearestRoad(car.x,car.z);if(!r)return;let a=r.ang;const e=Math.atan2(Math.sin(a-car.h),Math.cos(a-car.h));if(Math.abs(e)>Math.PI/2)a+=Math.PI;car.x=r.x;car.z=r.z;car.h=a;car.vx=car.vz=0;camX=car.x;camZ=car.z},
  home(){const r=W.nearestRoad(hub.x-30,hub.z);if(r){car.x=r.x;car.z=r.z;car.h=r.ang;}else{car.x=hub.x-30;car.z=hub.z;car.h=Math.PI/2;}car.vx=car.vz=0;car.u=car.w=0;camX=car.x;camZ=car.z},
  pause(p){run=!p},
  dispose(){
   cancelAnimationFrame(raf);ro.disconnect();io?.disconnect();
   if(!demo&&!external){window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur)}
   scene.traverse(n=>{if(n.geometry)n.geometry.dispose();const m=n.material;if(m)(Array.isArray(m)?m:[m]).forEach(x=>{x.map?.dispose();x.dispose()})});
   puffTex?.dispose();renderer.dispose();renderer.forceContextLoss?.();renderer.domElement.remove();
  }
 };
 refs.setNight(night);
 raf=requestAnimationFrame(frame);
 return api;
}
const STREET5=5;
