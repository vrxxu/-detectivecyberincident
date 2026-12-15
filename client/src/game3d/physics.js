// Аркадная физика машины и коллизии. Чистый JS, без three.js.
// Направление «вперёд» для угла h: (sin h, cos h) по осям (x, z). Вправо поворачивает, увеличивая h.
import {segDist,inPoly,RIVER_W} from './world.js';

export const CAR={maxRoad:26.0,maxGrass:11.5,maxRev:5.2,acc:12.5,brake:9.0,steer:1.42,radius:.92,len:1.7,width:.72};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const _o={cx:0,cz:0,t:0};

export function newCar(x,z,h=0){return{x,z,h,vx:0,vz:0,u:0,w:0,steer:0,impact:0,drift:0,road:true}}

// выталкивание круга (x,z,r) из препятствия; пишет нормаль в out, возвращает глубину проникновения или 0
function pushCircle(o,x,z,r,out){
 if(o.k===0){const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz),m=o.r+r;if(d>=m)return 0;if(d<1e-6){out.nx=1;out.nz=0}else{out.nx=dx/d;out.nz=dz/d}return m-d}
 const dx=x-o.x,dz=z-o.z,lx=dx*o.c+dz*o.s,lz=-dx*o.s+dz*o.c;
 const cx=clamp(lx,-o.hw,o.hw),cz=clamp(lz,-o.hd,o.hd),ex=lx-cx,ez=lz-cz,d=Math.hypot(ex,ez);
 if(d>=r)return 0;
 let nx,nz,pen;
 if(d>1e-6){nx=ex/d;nz=ez/d;pen=r-d}
 else{const px=o.hw-Math.abs(lx),pz=o.hd-Math.abs(lz);if(px<pz){nx=lx<0?-1:1;nz=0;pen=px+r}else{nx=0;nz=lz<0?-1:1;pen=pz+r}}
 out.nx=nx*o.c-nz*o.s;out.nz=nx*o.s+nz*o.c;return pen;
}

// все препятствия, которые трогают круг: объекты мира, река (кроме мостов) и край суши
export function collideCircle(W,x,z,r,hit,bridgePoint=null){
 let best=0;
 W.obsGrid.each(x-r-8,z-r-8,x+r+8,z+r+8,o=>{const p=pushCircle(o,x,z,r,hit.t);if(p>best){best=p;hit.nx=hit.t.nx;hit.nz=hit.t.nz}});
 // река
 const R=RIVER_W/2+r,rv=W.river;
 for(let i=1;i<rv.length;i++){
  const d=segDist(x,z,rv[i-1][0],rv[i-1][1],rv[i][0],rv[i][1],_o);
  if(d<R&&!W.onBridge(bridgePoint?.x??x,bridgePoint?.z??z)){const p=R-d;if(p>best){best=p;const l=d||1;hit.nx=(x-_o.cx)/l;hit.nz=(z-_o.cz)/l;if(!d){hit.nx=1;hit.nz=0}}}
 }
 // край суши: стена изнутри
 const L=W.land,inside=inPoly(L,x,z);
 for(let i=0;i<L.length;i++){
  const a=L[i],b=L[(i+1)%L.length],d=segDist(x,z,a[0],a[1],b[0],b[1],_o);
  if(!inside||d<r+1){
   const l=d||1;let nx=(x-_o.cx)/l,nz=(z-_o.cz)/l;
   if(!inside){nx=-nx;nz=-nz} // вне суши внутрь ведёт направление к ближайшей точке границы
   const p=inside?r+1-d:d+r+1;if(p>best){best=p;hit.nx=nx;hit.nz=nz}
  }
 }
 return best;
}

// Точки по периметру кузова: перед/зад, борта и углы. Такой footprint
// не даёт машине проскальзывать через стены боком или по диагонали.
const probes=[
 [0,0], [1.48,0],[-1.48,0], [0,.68],[0,-.68],
 [1.12,.62],[1.12,-.62],[-1.12,.62],[-1.12,-.62]
];
export function stepCar(c,inp,dt,W){
 dt=Math.min(dt,.04);
 const fx=Math.sin(c.h),fz=Math.cos(c.h),rx=Math.cos(c.h),rz=-Math.sin(c.h);
 let u=c.vx*fx+c.vz*fz,w=c.vx*rx+c.vz*rz;
 const road=W.onRoad(c.x,c.z);c.road=road;
 const lim=road?CAR.maxRoad:CAR.maxGrass;
 if(inp.up)u=Math.min(lim,u+CAR.acc*(1-Math.max(0,u)/(lim*1.12))*dt*(u<0?1.8:1));
 if(inp.down){if(u>.25)u=Math.max(0,u-CAR.brake*dt);else u=Math.max(-CAR.maxRev,u-CAR.acc*.48*dt)}
 // Инерция: отпущенный газ не обрубает скорость, машина плавно катится.
 u-=u*(road?.075:.22)*dt;

 if(u>lim)u=lim;
 const steer=(inp.right?1:0)-(inp.left?1:0),speedFactor=clamp(Math.abs(u)/4.2,0,1);
 const turn=CAR.steer*(1-.30*clamp(Math.abs(u)/CAR.maxRoad,0,1));
 c.steer+=(steer-c.steer)*Math.min(1,7*dt);
 c.h+=c.steer*turn*clamp(Math.abs(u)/1.1,0,1)*dt*(u>=0?1:-1);
 // Естественный занос от боковой нагрузки и переноса веса в повороте.
  // Чем выше скорость и резче руль, тем сильнее скольжение; сцепление
  // постепенно возвращается само, без отдельной кнопки ручника.
  const turnLoad=Math.abs(c.steer)*speedFactor;
  // Более выразительный силовой занос: руль активнее срывает заднюю ось,
  // а сцепление возвращается постепенно, чтобы дрифт ощущался в дуге.
  if(Math.abs(u)>2.0) w+=steer*(1.75+turnLoad*5.2)*speedFactor*dt;
  const grip=road?3.15:2.55;
  w*=Math.exp(-(grip/(1+turnLoad*2.0))*dt);
  w=clamp(w,-7.2,7.2);
 c.vx=fx*u+rx*w;c.vz=fz*u+rz*w;
 c.drift=Math.abs(w);
 // Дробим перемещение на короткие шаги и разрешаем скольжение вдоль стены.
 const sp=Math.hypot(c.vx,c.vz),n=Math.max(1,Math.ceil(sp*dt/.28)),h=dt/n;
 const hit={nx:0,nz:0,t:{nx:0,nz:0}};let impact=0;
 for(let s=0;s<n;s++){
  const oldX=c.x,oldZ=c.z;c.x+=c.vx*h;c.z+=c.vz*h;
  for(let it=0;it<4;it++){
   let any=false;
   for(const [off,side] of probes){
    const px=c.x+Math.sin(c.h)*off+Math.cos(c.h)*side;
    const pz=c.z+Math.cos(c.h)*off-Math.sin(c.h)*side;
    const pen=collideCircle(W,px,pz,CAR.radius,hit,{x:c.x,z:c.z});
    if(pen>0){
     any=true;c.x+=hit.nx*(pen+.012);c.z+=hit.nz*(pen+.012);
     const vn=c.vx*hit.nx+c.vz*hit.nz;
     if(vn<0){c.vx-=1.12*vn*hit.nx;c.vz-=1.12*vn*hit.nz;impact=Math.max(impact,-vn)}
    }
   }
   if(!any)break;
  }
  // Если всё ещё внутри препятствия, отменяем этот подшаг полностью.
  let stuck=false;
  for(const [off,side] of probes){
   const px=c.x+Math.sin(c.h)*off+Math.cos(c.h)*side,pz=c.z+Math.cos(c.h)*off-Math.sin(c.h)*side;
   if(collideCircle(W,px,pz,CAR.radius,hit,{x:c.x,z:c.z})>.03){stuck=true;break}
  }
  if(stuck){c.x=oldX;c.z=oldZ;const vn=c.vx*Math.sin(c.h)+c.vz*Math.cos(c.h);if(vn>0){c.vx*=.25;c.vz*=.25}break}
 }
 c.impact=impact;c.u=c.vx*Math.sin(c.h)+c.vz*Math.cos(c.h);c.w=c.vx*Math.cos(c.h)-c.vz*Math.sin(c.h);
 return c;
}
