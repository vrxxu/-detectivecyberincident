// Генератор 3D-мира района. Не зависит от three.js, поэтому проверяется обычными тестами.
// Карта 100×70 клеток разворачивается в мир S×S: посёлки становятся настоящими городками
// с улицами, кварталами, участками и заборами, а между ними идут шоссе, река и лес.
import {SETTLEMENTS,ROADS,LAND,RIVER} from '../../../shared/map.js';

export const S=22,STREET=10,BLOCK=44,PITCH=STREET+BLOCK,RIVER_W=30,HWAY_W=9;
const hyp=Math.hypot;

function rngOf(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}

// ---------- геометрия ----------
const _o={cx:0,cz:0,t:0};
export function segDist(px,pz,ax,az,bx,bz,o=_o){
 const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz;let t=l?((px-ax)*dx+(pz-az)*dz)/l:0;t=t<0?0:t>1?1:t;
 o.cx=ax+dx*t;o.cz=az+dz*t;o.t=t;return hyp(px-o.cx,pz-o.cz);
}
export function inPoly(poly,x,z){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const[a,b]=poly[i],[e,f]=poly[j];if((b>z)!==(f>z)&&x<(e-a)*(z-b)/(f-b)+a)c=!c}return c}
export function polyEdgeDist(poly,x,z){let m=1e9;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];m=Math.min(m,segDist(x,z,a[0],a[1],b[0],b[1],{}))}return m}
function segCross(a,b,c,d){
 const r=[b[0]-a[0],b[1]-a[1]],s=[d[0]-c[0],d[1]-c[1]],den=r[0]*s[1]-r[1]*s[0];if(Math.abs(den)<1e-9)return null;
 const t=((c[0]-a[0])*s[1]-(c[1]-a[1])*s[0])/den,u=((c[0]-a[0])*r[1]-(c[1]-a[1])*r[0])/den;
 return t>=0&&t<=1&&u>=0&&u<=1?{x:a[0]+r[0]*t,z:a[1]+r[1]*t,t,u}:null;
}
function spline(p,per=8){
 const out=[],P=i=>p[Math.max(0,Math.min(p.length-1,i))];
 for(let i=0;i<p.length-1;i++){const a=P(i-1),b=P(i),c=P(i+1),d=P(i+2);
  for(let k=0;k<per;k++){const t=k/per,t2=t*t,t3=t2*t,f=j=>.5*(2*b[j]+(-a[j]+c[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(-a[j]+3*b[j]-3*c[j]+d[j])*t3);out.push([f(0),f(1)])}}
 out.push(p[p.length-1]);return out;
}
function resample(p,step){
 const out=[p[0]];let acc=0;
 for(let i=1;i<p.length;i++){let a=p[i-1];const b=p[i];let d=hyp(b[0]-a[0],b[1]-a[1]);
  while(acc+d>=step){const f=(step-acc)/d;a=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];out.push(a);d=hyp(b[0]-a[0],b[1]-a[1]);acc=0}
  acc+=d}
 const l=p[p.length-1],e=out[out.length-1];if(hyp(l[0]-e[0],l[1]-e[1])>step*.3)out.push(l);return out;
}

// ---------- сетка для быстрых запросов ----------
export class Grid{
 constructor(cell){this.cell=cell;this.m=new Map();this.stamp=0}
 add(item,x0,z0,x1,z1){const c=this.cell;for(let i=Math.floor(x0/c);i<=Math.floor(x1/c);i++)for(let j=Math.floor(z0/c);j<=Math.floor(z1/c);j++){const k=i*65536+j;let a=this.m.get(k);if(!a)this.m.set(k,a=[]);a.push(item)}}
 each(x0,z0,x1,z1,fn){const c=this.cell,st=++this.stamp;for(let i=Math.floor(x0/c);i<=Math.floor(x1/c);i++)for(let j=Math.floor(z0/c);j<=Math.floor(z1/c);j++){const a=this.m.get(i*65536+j);if(!a)continue;for(const it of a){if(it._s===st)continue;it._s=st;fn(it)}}}
}

// что стоит на месте дела: части задают и коллизию, и модель (scene.js строит по тем же числам)
// ['b',dx,dz,w,d] — коробка, ['c',dx,dz,r] — столб или труба
export const LM={
 hub:{parts:[['b',0,-5,24,14],['b',-12,12,14,9]],name:'штаб'},
 office:{parts:[['b',0,0,18,14]]},
 boiler:{parts:[['b',-4,0,16,11],['c',8,-4,2.2],['c',12,0,2.2]]},
 water:{parts:[['b',-7,4,12,9],['c',8,-4,5]]},
 hospital:{parts:[['b',0,0,24,14]]},
 shop:{parts:[['b',0,-4,26,14]]},
 farm:{parts:[['b',-8,-6,14,20],['c',8,-8,3.2],['c',14,-8,3.2]]},
 derrick:{parts:[['b',0,0,7,7],['b',-12,11,9,6],['c',12,7,3.6]]},
 mast:{parts:[['b',0,0,5,5],['b',9,7,8,5]]}
};

const WALLS=[0xe8edf1,0xd5e1e9,0xf5f7f8,0xc8d8e2,0xd9e6e9,0xe3dfe0,0xbfd5e6,0xe6edf2];
const ROOFS=[0x8798a8,0x71879a,0x657887,0x526777,0x7898a8,0x8b9ca9,0x687987,0x91a4b2];
const APT=[0xdce5eb,0xc3d2dd,0xe7edf1,0xb9cbd5,0xcbd8e0];
const CARS=[0xb94f50,0x3b7195,0xc49b55,0xe9eff3,0x354858,0x628b91];

let cache=null;
export const getWorld=()=>cache||(cache=buildWorld());

export function buildWorld(){
 const rnd=rngOf(20261208),pick=a=>a[Math.floor(rnd()*a.length)];
 const land=LAND.map(([x,y])=>[x*S,y*S]);
 const river=resample(spline(RIVER.map(([x,y])=>[x*S,y*S]),6),12);
 const W={S,land,river,towns:[],hw:[],bridges:[],goals:{},sights:[],obstacles:[],buildings:[],fences:[],trees:[],parked:[],lamps:[],parks:[],streets:[],blocks:[],cross:[]};
 const xs=land.map(p=>p[0]),zs=land.map(p=>p[1]);
 W.bounds={x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)};

 // ----- города: размер по типу, затем подбираем место вне реки и на суше -----
 const sizeOf=s=>s.hub?[5,4]:s.type==='город'?[4,3]:s.type==='пгт'?[3,3]:s.type==='посёлок'?[3,2]:s.pop<500?[2,1]:s.type==='село'?[2,2]:[2,1];
 const rectOf=(cx,cz,c,r)=>{const w=c*PITCH+STREET,h=r*PITCH+STREET;return{x0:cx-w/2,z0:cz-h/2,x1:cx+w/2,z1:cz+h/2,w,h}};
 const okRect=R=>{
  const m=RIVER_W/2+26;
  for(const p of river)if(p[0]>R.x0-m&&p[0]<R.x1+m&&p[1]>R.z0-m&&p[1]<R.z1+m)return false;
  const mx=(R.x0+R.x1)/2,mz=(R.z0+R.z1)/2;
  for(const[x,z]of[[R.x0,R.z0],[R.x1,R.z0],[R.x1,R.z1],[R.x0,R.z1],[mx,R.z0],[mx,R.z1],[R.x0,mz],[R.x1,mz]])if(!inPoly(land,x,z)||polyEdgeDist(land,x,z)<30)return false;
  for(const t of W.towns)if(R.x0<t.x1+34&&R.x1>t.x0-34&&R.z0<t.z1+34&&R.z1>t.z0-34)return false;
  return true;
 };
 const offs=[];for(let dx=-176;dx<=176;dx+=11)for(let dz=-176;dz<=176;dz+=11)offs.push([dx,dz]);offs.sort((a,b)=>hyp(...a)-hyp(...b));
 const order=[...SETTLEMENTS].sort((a,b)=>sizeOf(b)[0]*sizeOf(b)[1]-sizeOf(a)[0]*sizeOf(a)[1]);
 for(const s of order){
  let[c,r]=sizeOf(s),placed=null;
  while(!placed){
   for(const[dx,dz]of offs){const R=rectOf(s.x*S+dx,s.y*S+dz,c,r);if(okRect(R)){placed={...R,cx:s.x*S+dx,cz:s.y*S+dz,cols:c,rows:r};break}}
   if(placed)break;
   if(c>1&&c>=r)c--;else if(r>1)r--;else if(c>1)c--;else throw new Error('нет места для '+s.id);
  }
  W.towns.push({id:s.id,name:s.name,type:s.type,hub:!!s.hub,mission:s.mission||null,kind:s.kind||null,pop:s.pop||0,...placed});
 }
 const T=id=>W.towns.find(t=>t.id===id);

 // ----- сетки для запросов -----
 const segGrid=new Grid(48),obsGrid=new Grid(32);
 const addSeg=(ax,az,bx,bz,hw,kind)=>{const s={ax,az,bx,bz,hw,kind};segGrid.add(s,Math.min(ax,bx)-hw,Math.min(az,bz)-hw,Math.max(ax,bx)+hw,Math.max(az,bz)+hw);return s};
 const addCirc=(x,z,r)=>{const o={k:0,x,z,r};W.obstacles.push(o);obsGrid.add(o,x-r,z-r,x+r,z+r);return o};
 const addBox=(x,z,w,d,a=0,height=0)=>{const c=Math.cos(a),s=Math.sin(a),hw=w/2,hd=d/2,ex=Math.abs(hw*c)+Math.abs(hd*s),ez=Math.abs(hw*s)+Math.abs(hd*c);const o={k:1,x,z,hw,hd,c,s,h:height};W.obstacles.push(o);obsGrid.add(o,x-ex,z-ez,x+ex,z+ez);return o};

 // ----- шоссе: сплайн между центрами городов, обрезанный по границам городов -----
 const inTown=(x,z,shrink=4)=>W.towns.find(t=>x>t.x0+shrink&&x<t.x1-shrink&&z>t.z0+shrink&&z<t.z1-shrink);
 let hid=0;
 for(const[a,b,via]of ROADS){
  const A=T(a),B=T(b);
  const dense=resample(spline([[A.cx,A.cz],...via.map(([x,y])=>[x*S,y*S]),[B.cx,B.cz]],10),9);
  let piece=[];const flush=()=>{if(piece.length>1)W.hw.push({id:hid++,a,b,pts:piece});piece=[]};
  for(let i=0;i<dense.length;i++){
   const p=dense[i],tp=inTown(p[0],p[1]);
   if(!tp){
    if(!piece.length&&i>0){ // вышли из города: точка на границе
     let lo=dense[i-1],hi=p;for(let k=0;k<14;k++){const m=[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2];if(inTown(m[0],m[1]))lo=m;else hi=m}piece.push(hi)}
    piece.push(p);
   }else if(piece.length){ // вошли в город: обрезаем по границе
    let lo=dense[i-1],hi=p;for(let k=0;k<14;k++){const m=[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2];if(inTown(m[0],m[1]))hi=m;else lo=m}piece.push(lo);flush();
   }
  }
  flush();
 }
 for(const h of W.hw)for(let i=1;i<h.pts.length;i++)addSeg(h.pts[i-1][0],h.pts[i-1][1],h.pts[i][0],h.pts[i][1],HWAY_W/2,'hw');

 // ----- мосты там, где шоссе пересекает реку -----
 for(const h of W.hw)for(let i=1;i<h.pts.length;i++)for(let j=1;j<river.length;j++){
  const X=segCross(h.pts[i-1],h.pts[i],river[j-1],river[j]);if(!X)continue;
  // Не склеиваем разные мосты только потому, что они расположены близко
  // вдоль извилистой реки: каждый отдельный переход должен иметь свою зону проезда.
  if(W.bridges.some(b=>hyp(b.x-X.x,b.z-X.z)<10))continue;
  const dx=h.pts[i][0]-h.pts[i-1][0],dz=h.pts[i][1]-h.pts[i-1][1],l=hyp(dx,dz);
  const rx=river[j][0]-river[j-1][0],rz=river[j][1]-river[j-1][1],rl=hyp(rx,rz)||1;
  // При косом пересечении реку нужно перекрыть более длинным мостом.
  const sinCross=Math.max(.35,Math.abs((dx*rz-dz*rx)/(l*rl)));
  const L=Math.min(150,(RIVER_W+HWAY_W+18)/sinCross+12);
  W.bridges.push({x:X.x,z:X.z,dx:dx/l,dz:dz/l,L,a:Math.atan2(dx,dz)});
 }
 for(const b of W.bridges){ // перила: непроходимые стенки по бокам
  const ang=Math.atan2(b.dz,b.dx);for(const sd of[-1,1]){const nx=-b.dz*sd,nz=b.dx*sd;addBox(b.x+nx*5.3,b.z+nz*5.3,b.L,.7,ang)}
 }

 // ----- города: улицы, кварталы, участки -----
 const mkLot=(t,bx,bz,li,lj)=>({x:bx+2+li*20+10,z:bz+2+lj*20+10});
 const sightKinds={sol:'sun',bar:'barsova',fed:'oil-town',bya:'whiteyar',lya:'lyantor',lok:'lokosovo',niz:'sortym',ugu:'ugut'};
 for(const t of W.towns){
  const sx=i=>t.x0+STREET/2+i*PITCH,sz=j=>t.z0+STREET/2+j*PITCH;
  t.sx=sx;t.sz=sz;
  for(let i=0;i<=t.cols;i++){W.streets.push({ax:sx(i),az:t.z0,bx:sx(i),bz:t.z1,w:STREET,t:t.id,v:1,i});addSeg(sx(i),t.z0,sx(i),t.z1,STREET/2,'st')}
  for(let j=0;j<=t.rows;j++){W.streets.push({ax:t.x0,az:sz(j),bx:t.x1,bz:sz(j),w:STREET,t:t.id,v:0,j});addSeg(t.x0,sz(j),t.x1,sz(j),STREET/2,'st')}
  if(t.cols>=2&&t.rows>=2)for(let i=1;i<t.cols;i++)for(let j=1;j<t.rows;j++)W.cross.push({x:sx(i),z:sz(j)});
 }
 for(const t of W.towns){
  const big=t.hub||t.type==='город'||t.type==='пгт';
  // квартал для дела (или штаба): ближайший к центру
  let best=null,bd=1e9;
  for(let i=0;i<t.cols;i++)for(let j=0;j<t.rows;j++){const bx=t.x0+STREET+i*PITCH,bz=t.z0+STREET+j*PITCH,d=hyp(bx+BLOCK/2-t.cx,bz+BLOCK/2-t.cz);if(d<bd){bd=d;best={i,j}}}
  const special=t.hub||t.mission;
  let park=null;if(!special&&t.cols*t.rows>=6){park={i:(best.i+1)%t.cols,j:(best.j+1)%t.rows}}
  // Выделяем отдельный квартал под достопримечательность. Он не содержит домов,
  // заборов и деревьев: крупная модель целиком помещается на земле и не заходит на улицы.
  const sightCandidates=[];
  for(let i=0;i<t.cols;i++)for(let j=0;j<t.rows;j++){
   if(special&&i===best.i&&j===best.j)continue;
   if(park&&i===park.i&&j===park.j)continue;
   const bx=t.x0+STREET+i*PITCH,bz=t.z0+STREET+j*PITCH,cx=bx+BLOCK/2,cz=bz+BLOCK/2;
   const score=special?hyp(cx-(t.x0+STREET+best.i*PITCH+BLOCK/2),cz-(t.z0+STREET+best.j*PITCH+BLOCK/2)):-hyp(cx-t.cx,cz-t.cz);
   sightCandidates.push({i,j,bx,bz,cx,cz,score});
  }
  sightCandidates.sort((a,b)=>b.score-a.score);
  const sightBlock=sightCandidates[0]||null;
  for(let i=0;i<t.cols;i++)for(let j=0;j<t.rows;j++){
   const bx=t.x0+STREET+i*PITCH,bz=t.z0+STREET+j*PITCH,cx=bx+BLOCK/2,cz=bz+BLOCK/2;
   W.blocks.push({x:cx,z:cz,s:BLOCK,t:t.id});
   if(sightKinds[t.id]&&sightBlock&&i===sightBlock.i&&j===sightBlock.j){
    W.sights.push({id:t.id,name:t.name,kind:sightKinds[t.id],x:cx,z:cz});
    // Невысокая площадка-пьедестал и коллизия вокруг достопримечательности.
    addBox(cx,cz,34,34,0,20);
    continue;
   }
   // заборы по периметру газона с проёмами для въезда
   const L0=bx+2,L1=bx+BLOCK-2,M0=bz+2,M1=bz+BLOCK-2,fc=pick([0xf4f0e6,0xb98a5a,0xe9e2d0]);
   const gap=[[0,6],[14,26],[34,40]];
   const isSpecial=special&&i===best.i&&j===best.j;
   for(const[g0,g1]of gap){
    for(const edge of[0,1]){
     const z=edge?M1:M0,x=edge?L1:L0,len=g1-g0;
     if(!isSpecial||g0===0||g1===40){
      W.fences.push({x:L0+g0+len/2,z,w:len,d:.5,c:fc});addBox(L0+g0+len/2,z,len,.6);
      W.fences.push({x,z:M0+g0+len/2,w:.5,d:len,c:fc});addBox(x,M0+g0+len/2,.6,len);
     }
    }
   }
   // фонари на углах
   for(const[px,pz]of[[L0+.8,M0+.8],[L1-.8,M0+.8],[L0+.8,M1-.8],[L1-.8,M1-.8]])if(rnd()<.35){W.lamps.push({x:px,z:pz});addCirc(px,pz,.5)}
   if(isSpecial){ // здание дела занимает квартал целиком
    const kind=t.hub?'hub':t.kind,spec=LM[kind],landmarkHeight={hub:12,office:9,boiler:10,water:15,hospital:10,shop:8,farm:8,derrick:44,mast:50}[kind]||10;
    for(const p of spec.parts){if(p[0]==='b')addBox(cx+p[1],cz+p[2],p[3],p[4],0,landmarkHeight);else addCirc(cx+p[1],cz+p[2],p[3])}
    const id=t.id,zx=cx,zz=bz-STREET/2; // зона въезда на улице у верхней стороны квартала
    W.goals[id]={id,x:zx,z:zz,r:12,bx:cx,bz:cz,kind,name:t.name,mission:t.mission,top:true};
    for(const[px,pz]of[[L0+3,M0+3],[L1-3,M0+3],[L0+3,M1-3],[L1-3,M1-3]]){W.trees.push({x:px,z:pz,s:1.1,tint:rnd()});addCirc(px,pz,1)}
    continue;
   }
   if(park&&park.i===i&&park.j===j){
    W.parks.push({x:cx,z:cz});addCirc(cx,cz,3.4);
    for(let k=0;k<9;k++){const a=k/9*Math.PI*2+.3,px=cx+Math.cos(a)*13,pz=cz+Math.sin(a)*13;W.trees.push({x:px,z:pz,s:1.2,tint:rnd()});addCirc(px,pz,1.1)}
    for(let k=0;k<4;k++){const a=k*Math.PI/2+.8,px=cx+Math.cos(a)*7,pz=cz+Math.sin(a)*7;W.trees.push({x:px,z:pz,s:.9,tint:rnd()});addCirc(px,pz,.9)}
    continue;
   }
   const dc=hyp(cx-t.cx,cz-t.cz)/Math.max(t.w,t.h);
   for(let li=0;li<2;li++)for(let lj=0;lj<2;lj++){
    const lot=mkLot(t,bx,bz,li,lj),r=rnd();
    // сторона, к которой дом поворачивается дверью: ближайшая улица квартала
    const door=li===0?(lj===0?(rnd()<.5?3:0):(rnd()<.5?3:2)):(lj===0?(rnd()<.5?1:0):(rnd()<.5?1:2)); // 0 с,1 в,2 ю,3 з
    if(big&&dc<.28&&r<.55){ // многоэтажка в центре
     const w=13+rnd()*3,d=11+rnd()*3,h=16+rnd()*26;
     const o={x:lot.x+(rnd()-.5)*2,z:lot.z+(rnd()-.5)*2,w,d,h,type:'apt',wall:pick(APT),roof:0x8a8f94,door};W.buildings.push(o);addBox(o.x,o.z,w,d,0,h+3);
    }else if(r<(big?.62:.78)){
     const w=9+rnd()*3,d=8+rnd()*3,h=4+rnd()*1.4;
     const o={x:lot.x+(rnd()-.5)*2.5,z:lot.z+(rnd()-.5)*2.5,w,d,h,type:'house',wall:pick(WALLS),roof:pick(ROOFS),ridge:rnd()<.5?0:1,door};W.buildings.push(o);addBox(o.x,o.z,w,d,0,h+3);
     if(rnd()<.55){const tx=lot.x+(rnd()<.5?-1:1)*7.5,tz=lot.z+(rnd()<.5?-1:1)*7.5;W.trees.push({x:tx,z:tz,s:.8+rnd()*.5,tint:rnd()});addCirc(tx,tz,.9)}
    }else if(r<(big?.82:.88)&&big){
     const w=14+rnd()*3,d=10+rnd()*2,o={x:lot.x,z:lot.z,w,d,h:5.5,type:'shop',wall:pick(WALLS),roof:pick([0x2f8f9d,0xd9473f,0xf0b429,0x3b7dd8]),door};W.buildings.push(o);addBox(o.x,o.z,w,d,0,o.h+3);
    }else{ // сад с деревьями и сараем
     for(let k=0;k<2;k++){const tx=lot.x+(rnd()-.5)*12,tz=lot.z+(rnd()-.5)*12;W.trees.push({x:tx,z:tz,s:.9+rnd()*.5,tint:rnd()});addCirc(tx,tz,1)}
     if(rnd()<.6){const o={x:lot.x+5,z:lot.z-5,w:4,d:3.4,h:2.6,type:'shed',wall:pick(WALLS),roof:pick(ROOFS),ridge:0,door};W.buildings.push(o);addBox(o.x,o.z,4,3.4,0,o.h+2)}
    }
   }
  }
  // припаркованные машины вдоль улиц (с одной стороны, чтобы оставался проезд)
  const spots=[];
  for(let j=0;j<=t.rows;j++)for(let i=0;i<t.cols;i++)spots.push({h:1,x:t.x0+STREET+i*PITCH+BLOCK/2,z:t.sz(j)});
  for(let i=0;i<=t.cols;i++)for(let j=0;j<t.rows;j++)spots.push({h:0,x:t.sx(i),z:t.z0+STREET+j*PITCH+BLOCK/2});
  for(const sp of spots)if(rnd()<.32){
   const off=(rnd()<.5?-1:1)*3.1,k=(rnd()-.5)*14;
   const x=sp.h?sp.x+k:sp.x+off,z=sp.h?sp.z+off:sp.z+k;
   if(W.goals[t.id]&&hyp(x-W.goals[t.id].x,z-W.goals[t.id].z)<20)continue; // зона въезда остаётся свободной
   let atHw=false;segGrid.each(x-20,z-20,x+20,z+20,q=>{if(q.kind==='hw'&&segDist(x,z,q.ax,q.az,q.bx,q.bz,{})<14)atHw=true});if(atHw)continue; // у въезда с шоссе не паркуемся
   W.parked.push({x,z,h:sp.h,c:pick(CARS)});sp.h?addBox(x,z,4.4,2.1):addBox(x,z,2.1,4.4);
  }
 }

 // ----- лес: кластеры по шуму, вдали от дорог, городов и реки -----
 const nz=(x,z)=>Math.sin(x*.0062+1.3)*Math.cos(z*.0071)+Math.sin((x+z)*.0113)*.6+Math.cos((x-z)*.0049+2)*.5;
 const nearSeg=(x,z,m)=>{let hit=false;segGrid.each(x-m-60,z-m-60,x+m+60,z+m+60,s=>{if(segDist(x,z,s.ax,s.az,s.bx,s.bz)<s.hw+m)hit=true});return hit};
 // Зелёные окраины вокруг населённых пунктов: небольшие рощи и деревья
 // вдоль подъездов, чтобы застройка естественно переходила в ландшафт.
 for(const t of W.towns){
  let placed=0,tries=0;
  while(placed<24&&tries++<260){
   const a=rnd()*Math.PI*2,dist=18+rnd()*58;
   const x=t.cx+Math.cos(a)*(t.w/2+dist),z=t.cz+Math.sin(a)*(t.h/2+dist);
   if(!inPoly(land,x,z)||polyEdgeDist(land,x,z)<8)continue;
   if(W.towns.some(q=>x>q.x0-13&&x<q.x1+13&&z>q.z0-13&&z<q.z1+13))continue;
   let wd=1e9;for(let i=1;i<river.length;i++)wd=Math.min(wd,segDist(x,z,river[i-1][0],river[i-1][1],river[i][0],river[i][1],{}));
   if(wd<RIVER_W/2+12||nearSeg(x,z,11))continue;
   if(W.trees.some(q=>hyp(x-q.x,z-q.z)<5))continue;
   const tree={x,z,s:.85+rnd()*.85,tint:rnd()};W.trees.push(tree);addCirc(x,z,1.15);placed++;
  }
 }
 for(let n=0;n<11000&&W.trees.length<5200;n++){
  const x=W.bounds.x0+rnd()*(W.bounds.x1-W.bounds.x0),z=W.bounds.z0+rnd()*(W.bounds.z1-W.bounds.z0);
  if(nz(x,z)<.35||!inPoly(land,x,z)||polyEdgeDist(land,x,z)<7)continue;
  if(W.towns.some(t=>x>t.x0-12&&x<t.x1+12&&z>t.z0-12&&z<t.z1+12))continue;
  let wd=1e9;for(let i=1;i<river.length;i++)wd=Math.min(wd,segDist(x,z,river[i-1][0],river[i-1][1],river[i][0],river[i][1],{}));
  if(wd<RIVER_W/2+9||nearSeg(x,z,7))continue;
  W.trees.push({x,z,s:1.1+rnd()*.9,tint:rnd()});addCirc(x,z,1.15);
 }

 // Достопримечательности размещены в заранее освобождённых кварталах выше.

 // ----- запросы -----
 W.obsGrid=obsGrid;W.segGrid=segGrid;
 W.onRoad=(x,z)=>{let on=false;segGrid.each(x-6,z-6,x+6,z+6,s=>{if(!on&&segDist(x,z,s.ax,s.az,s.bx,s.bz)<=s.hw+.4)on=true});return on};
 W.onBridge=(x,z)=>{for(const b of W.bridges){const h=b.L/2;if(segDist(x,z,b.x-b.dx*h,b.z-b.dz*h,b.x+b.dx*h,b.z+b.dz*h)<5.8)return true}return false};
 W.nearestRoad=(x,z,radius=700)=>{let best=null,bd=1e9;segGrid.each(x-radius,z-radius,x+radius,z+radius,s=>{const hit={};const d=segDist(x,z,s.ax,s.az,s.bx,s.bz,hit);if(d<bd){bd=d;best={x:hit.cx,z:hit.cz,ang:Math.atan2(s.bx-s.ax,s.bz-s.az),distance:d}}});return best};
 W.toKm=u=>u/S*4.6;
 return W;
}
