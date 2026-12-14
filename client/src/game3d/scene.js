// Построение 3D-сцены по данным мира. Всё статичное сливается в несколько мешей,
// чтобы отрисовка шла десятками вызовов, а не тысячами.
import * as THREE from '../vendor/three/three.module.js';
import {STREET,BLOCK,RIVER_W,HWAY_W,LM} from './world.js';

const colCache=new Map();
export const col=h=>{let c=colCache.get(h);if(!c){const k=new THREE.Color(h);c=[k.r,k.g,k.b];colCache.set(h,c)}return c};
const shade=(c,f)=>[c[0]*f,c[1]*f,c[2]*f];

// ---------- конструктор мешей: плоское затенение, цвет в вершинах ----------
class B{
 constructor(){this.p=[];this.n=[];this.c=[]}
 tri(a,b,c,k){
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
  for(const v of[a,b,c]){this.p.push(v[0],v[1],v[2]);this.n.push(nx,ny,nz);this.c.push(k[0],k[1],k[2])}
 }
 quad(a,b,c,d,k){this.tri(a,b,c,k);this.tri(a,c,d,k)}
 // четырёхугольник с заданной наружной нормалью: порядок вершин подбирается сам
 quadN(a,b,c,d,n,k){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
  const x=u[1]*v[2]-u[2]*v[1],y=u[2]*v[0]-u[0]*v[2],z=u[0]*v[1]-u[1]*v[0];
  if(x*n[0]+y*n[1]+z*n[2]>=0)this.quad(a,b,c,d,k);else this.quad(a,d,c,b,k)}
 box(cx,y,cz,w,h,d,k,top){
  const x0=cx-w/2,x1=cx+w/2,z0=cz-d/2,z1=cz+d/2,y1=y+h,kt=top||k;
  this.quad([x0,y1,z0],[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],kt);
  this.quad([x1,y,z0],[x1,y1,z0],[x1,y1,z1],[x1,y,z1],k);
  this.quad([x0,y,z1],[x0,y1,z1],[x0,y1,z0],[x0,y,z0],k);
  this.quad([x1,y,z1],[x1,y1,z1],[x0,y1,z1],[x0,y,z1],k);
  this.quad([x0,y,z0],[x0,y1,z0],[x1,y1,z0],[x1,y,z0],k);
 }
 // двускатная крыша; rot=1 поворачивает конёк на 90°
 gable(cx,y,cz,w,d,rh,k,kw,rot){
  // Крыша всегда остаётся в пределах габаритов стен; меняется только направление конька.
  // Раньше при rot=1 ширина и глубина менялись местами, из-за чего скаты съезжали с дома.
  const ox=.5,oz=.5;
  if(!rot){
   const x0=cx-w/2-ox,x1=cx+w/2+ox,z0=cz-d/2-oz,z1=cz+d/2+oz,rz=y+rh;
   this.quad([x0,y,z1],[x1,y,z1],[x1,rz,cz],[x0,rz,cz],k);
   this.quad([x1,y,z0],[x0,y,z0],[x0,rz,cz],[x1,rz,cz],shade(k,.86));
   this.tri([cx+w/2,y,cz-d/2],[cx+w/2,y,cz+d/2],[cx+w/2,rz,cz],kw);
   this.tri([cx-w/2,y,cz+d/2],[cx-w/2,y,cz-d/2],[cx-w/2,rz,cz],kw);
  }else{
   const x0=cx-w/2-ox,x1=cx+w/2+ox,z0=cz-d/2-oz,z1=cz+d/2+oz,rz=y+rh;
   this.quad([x0,y,z0],[x0,y,z1],[cx,rz,z1],[cx,rz,z0],k);
   this.quad([x1,y,z1],[x1,y,z0],[cx,rz,z0],[cx,rz,z1],shade(k,.86));
   this.tri([cx-w/2,y,cz-d/2],[cx+w/2,y,cz-d/2],[cx,y+rh,cz-d/2],kw);
   this.tri([cx+w/2,y,cz+d/2],[cx-w/2,y,cz+d/2],[cx,y+rh,cz+d/2],kw);
  }
 }
 cyl(cx,y,cz,r,h,k,seg=8,r2){
  r2=r2??r;
  for(let i=0;i<seg;i++){
   const a=i/seg*Math.PI*2,b=(i+1)/seg*Math.PI*2;
   const p0=[cx+Math.sin(a)*r,y,cz+Math.cos(a)*r],p1=[cx+Math.sin(b)*r,y,cz+Math.cos(b)*r],q0=[cx+Math.sin(a)*r2,y+h,cz+Math.cos(a)*r2],q1=[cx+Math.sin(b)*r2,y+h,cz+Math.cos(b)*r2];
   this.quad(p0,q0,q1,p1,k);
   if(r2>0)this.tri([cx,y+h,cz],q1,q0,shade(k,1.08));
  }
 }
 cone(cx,y,cz,r,h,k,seg=7){this.cyl(cx,y,cz,r,h,k,seg,0)}
 // плоская полоса вдоль ломаной: стыки сглажены усреднёнными нормалями
 ribbon(pts,w,y,k){
  const hw=w/2,L=[],R=[],n=pts.length;
  for(let i=0;i<n;i++){
   const a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)];let dx=b[0]-a[0],dz=b[1]-a[1];const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
   let nx=-dz,nz=dx;
   if(i>0&&i<n-1){const p=pts[i-1],q=pts[i],q2=pts[i+1],ax=q[0]-p[0],az=q[1]-p[1],bx=q2[0]-q[0],bz=q2[1]-q[1],la=Math.hypot(ax,az)||1,lb=Math.hypot(bx,bz)||1;
    let mx=-az/la-bz/lb,mz=ax/la+bx/lb;const ml=Math.hypot(mx,mz)||1;mx/=ml;mz/=ml;const c=Math.max(.6,mx*(-az/la)+mz*(ax/la));nx=mx/c;nz=mz/c}
   L.push([pts[i][0]+nx*hw,y,pts[i][1]+nz*hw]);R.push([pts[i][0]-nx*hw,y,pts[i][1]-nz*hw]);
  }
  for(let i=1;i<n;i++)this.quadN(R[i-1],L[i-1],L[i],R[i],[0,1,0],k);
 }
 flat(x0,z0,x1,z1,y,k){this.quadN([x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],[0,1,0],k)}
 // окно на стене с нормалью (nx,nz)
 win(x,y,z,nx,nz,ww,wh){const tx=-nz*ww/2,tz=nx*ww/2,o=.03;
  this.quadN([x+tx+nx*o,y,z+tz+nz*o],[x-tx+nx*o,y,z-tz+nz*o],[x-tx+nx*o,y+wh,z-tz+nz*o],[x+tx+nx*o,y+wh,z+tz+nz*o],[nx,0,nz],[1,1,1])}
 geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.computeBoundingSphere();return g}
}

// ---------- модели зданий ----------
const DOORS=[[0,-1],[1,0],[0,1],[-1,0]]; // с, в, ю, з
function house(g,w_,o){
 const wall=col(o.wall),roof=col(o.roof),{x,z,w,d,h}=o;
 g.box(x,.25,z,w,h,d,wall);
 if(o.type==='apt'){
  g.box(x,.25+h,z,w+.6,.5,d+.6,col(0xdce7ef));g.box(x,.25+h+.5,z,w+1.1,.12,d+1.1,col(0xf5f9fc));
  const rows=Math.floor(h/3.3),cols=Math.floor(w/3.4);
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const wx=x-w/2+(c+.5)*w/cols,wy=1.6+r*3.3;
   w_.win(wx,wy,z+d/2,0,1,1.6,1.7);w_.win(wx,wy,z-d/2,0,-1,1.6,1.7)}
  const rc=Math.floor(d/3.6);for(let r=0;r<rows;r++)for(let c=0;c<rc;c++){const wz=z-d/2+(c+.5)*d/rc,wy=1.6+r*3.3;w_.win(x+w/2,wy,wz,1,0,1.6,1.7);w_.win(x-w/2,wy,wz,-1,0,1.6,1.7)}
  return;
 }
 if(o.type==='shop'){
  g.box(x,.25+h,z,w+.8,.5,d+.8,roof);g.box(x,.25+h+.5,z,w+1.5,.12,d+1.5,col(0xf4f9fc));
  const[dx,dz]=DOORS[o.door];g.box(x+dx*(w/2+.9),.25+3,z+dz*(d/2+.9),dz?w*.6:1.8,.4,dx?d*.6:1.8,shade(roof,1.15));
  g.box(x,.25+h+.5,z,w*.35,1.4,d*.35,shade(wall,.9));
  const n=Math.floor(w/4);for(let i=0;i<n;i++){w_.win(x-w/2+(i+.5)*w/n,1.1,z+d/2,0,1,2.6,2.4);w_.win(x-w/2+(i+.5)*w/n,1.1,z-d/2,0,-1,2.6,2.4)}
  return;
 }
 const rh=o.type==='shed'?1.4:2.6;
 g.gable(x,.25+h,z,w,d,rh,roof,wall,o.ridge);
 // Снежный слой лежит непосредственно на скатах: тот же контур и уклон, небольшой вертикальный отступ.
 g.gable(x,.25+h+.035,z,w,d,rh+.035,col(0xf4f8fb),col(0xe4edf3),o.ridge);
 if(o.type==='shed')return;
 const[dx,dz]=DOORS[o.door];
 g.box(x+dx*(w/2+.03),.25,z+dz*(d/2+.03),dx?.1:1.3,2.3,dz?.1:1.3,col(0x6b4a33));
 for(const[nx,nz]of[[0,1],[0,-1],[1,0],[-1,0]]){
  const len=nx?d:w,ts=len>9?[-3,3]:[0];
  for(const t of ts)w_.win(x+(nx?nx*w/2:t),2.2,z+(nz?nz*d/2:t),nx,nz,1.3,1.3);
 }
 if(o.type==='house'&&(o.roof&3)===0)g.box(x+(o.ridge?0:w*.25),.25+h+rh*.4,z+(o.ridge?d*.25:0),.9,rh*1.1,.9,shade(wall,.8));
}

// Модели зданий дел. Числа повторяют LM из world.js (там коллизия).
function landmark(g,w_,k,cx,cz,id){
 const white=col(0xf5f1e8),grey=col(0x9aa3ab),dark=col(0x3a444d),metal=col(0xb7c0c8);
 const kf=col(0x2f8f9d);
 // асфальтовая площадка под зданием дела
 g.box(cx,.26,cz,BLOCK-6,.12,BLOCK-6,col(0x6d747b));
 const wins=(x,y0,z,w,d,rows,cols,floorH=3.4)=>{for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const wx=x-w/2+(c+.5)*w/cols,wy=y0+r*floorH;w_.win(wx,wy,z+d/2,0,1,1.9,1.9);w_.win(wx,wy,z-d/2,0,-1,1.9,1.9)}};
 if(k==='hub'){
  g.box(cx,.3,cz-5,24,16,14,col(0x2e5fa8));g.box(cx,16.3,cz-5,24.8,.6,14.8,col(0x1d3d6e));wins(cx,2,cz-5,24,14,4,7,3.5);
  g.box(cx-12,.3,cz+12,14,6,9,col(0xdfe3e6));g.box(cx-12,6.3,cz+12,14.6,.5,9.6,grey);
  for(const gx of[-15,-9])g.box(cx+gx,.3,cz+16.6,4.6,4.4,.4,dark); // ворота гаража
  g.cyl(cx+8,16.9,cz-5,.35,16,metal,6);g.box(cx+8,32,cz-5,2.4,.4,.4,metal);
  g.box(cx,17,cz+2.2,10,3,.5,col(0xe9eef2));
  return;
 }
 if(k==='office'){
  g.box(cx,.3,cz,18,13,14,col(0xdfe6ea));g.box(cx,13.3,cz,18.6,.8,14.6,kf);g.box(cx,.3+3.2,cz+7.05,18.2,1.0,.3,kf);
  wins(cx,1.8,cz,18,14,3,5,3.8);g.box(cx,14.1,cz,6,2.2,5,grey);g.box(cx+5,.3,cz+10,6,.2,5,col(0x4c535a));
  return;
 }
 if(k==='boiler'){
  g.box(cx-4,.3,cz,16,9,11,col(0xb5513a));g.box(cx-4,9.3,cz,16.6,.6,11.6,dark);wins(cx-4,2,cz,16,11,2,4,3.2);
  for(const[dx,dz]of[[8,-4],[12,0]]){g.cyl(cx+dx,.3,cz+dz,2.2,26,col(0xd9d4cb),10,1.7);g.cyl(cx+dx,22,cz+dz,1.85,2.2,col(0xc0392b),10,1.85)}
  g.box(cx-4,3.5,cz+7,10,.7,.7,metal);g.box(cx+3,.3,cz+9,9,2,3,col(0x7a8791));
  return;
 }
 if(k==='water'){
  g.box(cx-7,.3,cz+4,12,7,9,col(0xc9dce8));g.box(cx-7,7.3,cz+4,12.6,.5,9.6,col(0x2f6e9c));wins(cx-7,2,cz+4,12,9,1,4);
  for(const[a,b]of[[-3,-3],[3,-3],[-3,3],[3,3]])g.cyl(cx+8+a,.3,cz-4+b,.45,14,metal,6);
  g.cyl(cx+8,14.3,cz-4,5.2,7,col(0x4a97d0),14);g.cone(cx+8,21.3,cz-4,5.4,3,col(0x2f6e9c),14);
  g.cyl(cx+8,.3,cz-4,3.2,.5,col(0x8d969d),10);
  return;
 }
 if(k==='hospital'){
  g.box(cx,.3,cz,24,11,14,white);g.box(cx,11.3,cz,24.6,.6,14.6,col(0xe6eaed));wins(cx,2,cz,24,14,3,7,3.4);
  g.box(cx,13,cz+7.1,5.4,1.4,.3,col(0xd9473f),col(0xd9473f));g.box(cx,11.9,cz+7.1,1.4,3.6,.3,col(0xd9473f));g.box(cx,12.5,cz+7.1,5.4,1.4,.3,col(0xd9473f));
  g.box(cx+8,11.9,cz-2,7,.2,7,col(0x5a6670));g.box(cx+8,12.1,cz-2,5.4,.05,5.4,col(0xf0b429));
  g.box(cx-6,.3,cz+10,6,3,.4,col(0x2f8f9d)); // козырёк
  return;
 }
 if(k==='shop'){
  g.box(cx,.3,cz-4,26,8,14,col(0xf0ead8));g.box(cx,8.3,cz-4,26.8,1.1,14.8,col(0xd9473f));
  g.box(cx,6.2,cz+3.9,26,.5,3.2,col(0xd9473f),shade(col(0xd9473f),1.2));
  for(let i=0;i<7;i++){w_.win(cx-11+i*3.7,1.3,cz+3.02,0,1,3,3.2)}
  g.box(cx,10.2,cz-4,12,2.4,.5,col(0x2f8f9d));
  for(let i=0;i<4;i++)g.box(cx-9+i*6,.3,cz+13,3,.1,5.5,col(0xf0ead8));
  return;
 }
 if(k==='farm'){
  g.box(cx-8,.3,cz-6,14,6,20,col(0xb5413a));g.gable(cx-8,6.3,cz-6,14,20,4.6,col(0x7c2d28),col(0xb5413a),1);
  g.box(cx-8,.3,cz+4.1,6,5,.3,col(0xf5f1e8));
  for(const dx of[8,14]){g.cyl(cx+dx,.3,cz-8,3.2,13,col(0xcfd6db),10);g.cone(cx+dx,13.3,cz-8,3.4,3,col(0x8d969d),10)}
  for(let i=0;i<4;i++)g.cyl(cx+8+i*3.4,.3,cz+9,1.5,1.7,col(0xe0c04a),8);
  return;
 }
 if(k==='derrick'){
  const hh=34;for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])g.quad([cx+a*3.2,.3,cz+b*3.2],[cx+a*3.2+.6,.3,cz+b*3.2],[cx+a*.5+.6,hh,cz+b*.5],[cx+a*.5,hh,cz+b*.5],metal);
  for(let y=6;y<hh;y+=7){const f=1-y/hh,r=3.4*f+.6;g.box(cx,y,cz-r,r*2,.4,.4,metal);g.box(cx,y,cz+r,r*2,.4,.4,metal);g.box(cx-r,y,cz,.4,.4,r*2,metal);g.box(cx+r,y,cz,.4,.4,r*2,metal)}
  g.box(cx,hh,cz,2.4,1.5,2.4,col(0xd9473f));
  g.box(cx-12,.3,cz+11,9,4.5,6,col(0xdfe6ea));g.box(cx-12,4.8,cz+11,9.6,.5,6.6,col(0x2f8f9d));w_.win(cx-12,2,cz+14.02,0,1,6,1.6);
  g.cyl(cx+12,.3,cz+7,3.6,5,col(0x8d969d),12);g.cyl(cx+12,5.3,cz+7,3.7,.5,col(0xd9473f),12);
  g.box(cx+4,.3,cz-9,9,.3,.3,col(0xf0b429));g.box(cx+4,1.4,cz-9,2.2,2.2,.8,col(0xf0b429)); // качалка
  return;
 }
 if(k==='mast'){
  const hh=52;for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])g.quad([cx+a*2.6,.3,cz+b*2.6],[cx+a*2.6+.5,.3,cz+b*2.6],[cx+a*.3+.5,hh,cz+b*.3],[cx+a*.3,hh,cz+b*.3],col(0xd9473f));
  for(let y=5;y<hh;y+=6){const f=1-y/hh,r=2.6*f+.4;g.box(cx,y,cz-r,r*2,.3,.3,metal);g.box(cx,y,cz+r,r*2,.3,.3,metal);g.box(cx-r,y,cz,.3,.3,r*2,metal);g.box(cx+r,y,cz,.3,.3,r*2,metal)}
  for(let i=0;i<3;i++)g.box(cx+Math.cos(i*2.1)*1.6,hh-6-i*5,cz+Math.sin(i*2.1)*1.6,2.4,.5,1.4,col(0xf5f1e8));
  g.box(cx+9,.3,cz+7,8,4,5,col(0xdfe6ea));g.box(cx+9,4.3,cz+7,8.6,.4,5.6,grey);
  return;
 }
}

// ---------- достопримечательности населённых пунктов ----------
function townLandmark(g,x,z,kind){
 const stone=col(0xd8d4c9),white=col(0xf1eee5),wood=col(0x916b4d),roof=col(0x315c78),gold=col(0xd6a33c),red=col(0xb94d3d),green=col(0x55745b),metal=col(0x9caab2);
 // Контрастная отдельная площадь с яркой окантовкой делает ориентир заметным издалека.
 const accent=kind==='sun'?gold:kind==='barsova'?green:kind==='oil-town'?red:kind==='whiteyar'?roof:kind==='lyantor'?gold:kind==='lokosovo'?red:kind==='sortym'?green:wood;
 g.box(x,.26,z,39,.08,39,stone);
 g.box(x,.34,z-17,36,.16,1.1,accent);g.box(x,.34,z+17,36,.16,1.1,accent);
 g.box(x-17,.34,z,1.1,.16,34,accent);g.box(x+17,.34,z,1.1,.16,34,accent);
 const church=(cx,cz,scale=1)=>{g.box(cx,.25,cz,10*scale,8*scale,8*scale,white);g.cone(cx,8.2*scale,cz,5.8*scale,5*scale,roof,8);g.cyl(cx,13*scale,cz,.35*scale,3*scale,gold,6);g.box(cx,15*scale,cz,.35*scale,2.4*scale,.35*scale,gold);g.box(cx,16*scale,cz,1.8*scale,.28*scale,.28*scale,gold);g.box(cx+7*scale,.25,cz+1,3*scale,12*scale,3*scale,white);g.cone(cx+7*scale,12.2*scale,cz+1,2.5*scale,4*scale,roof,7)};
 if(kind==='sun'){
  g.box(x,.25,z,2,12,2,red);g.box(x,12.2,z,12,1.1,1.2,gold);g.cyl(x,18,z,.35,8,gold,10);for(let i=0;i<12;i++){const a=i*Math.PI/6;g.box(x+Math.cos(a)*5,18+Math.sin(a)*5,z,.65,2.1,.65,gold)}church(x+11,z+5,.85);g.box(x-11,.25,z,12,.5,8,stone);
 }else if(kind==='barsova'){
  // музейный павильон, настил и высокий береговой уступ
  g.box(x,.25,z,17,5,12,wood);g.box(x,5.3,z,18,.5,13,roof);g.box(x,.4,z+9,20,.25,3,wood);for(let i=0;i<5;i++)g.cyl(x-8+i*4,.3,z+11,.16,1.4,wood,6);g.box(x+11,2,z-3,1,4,1,stone);g.cone(x+11,4.2,z-3,1.5,2,green,7);g.box(x-11,.2,z-7,14,.4,9,col(0x8c9da4));
 }else if(kind==='oil-town'){
  g.box(x,.25,z,13,7,10,white);g.cone(x,7.3,z,7,4,roof,8);g.cyl(x,12,z,.25,3,gold,6);g.box(x+11,.25,z,12,.5,8,stone);g.cyl(x+11,1,z,1.2,6,metal,12);g.cyl(x+11,7,z,1.8,.5,red,12);g.box(x-11,.25,z+9,13,1,1,green);
 }else if(kind==='whiteyar'){
  church(x,z,.95);g.box(x-11,.25,z+13,14,.4,10,stone);g.cyl(x-11,1,z+13,1.4,5,red,12);g.box(x-11,6,z+13,5,.5,.5,gold);g.box(x+11,.25,z+13,14,.3,7,col(0x78949d));
 }else if(kind==='lyantor'){
  // Спиральная нефтяная стела с зеркальными шарами и этно-павильон
  g.cyl(x,.25,z,.55,13,metal,10);for(let i=0;i<5;i++){const a=i*1.1,r=3+i*1.1;g.cyl(x+Math.cos(a)*r,2+i*2.1,z+Math.sin(a)*r,.28,4,red,8)}for(let i=0;i<3;i++)g.cyl(x-10+i*4,2,z+9,.9,1.8,metal,12);g.box(x+11,.25,z,12,4,9,wood);g.cone(x+11,4.3,z,6,3,roof,7);
 }else if(kind==='lokosovo'){
  church(x,z,.8);g.box(x-11,.25,z+11,14,.5,9,stone);g.cyl(x-11,1,z+11,1.1,4,red,10);g.box(x+11,.25,z+11,14,.3,5,col(0x78949d));g.cyl(x+11,1,z+11,.2,2,wood,6);
 }else if(kind==='sortym'){
  g.box(x,.25,z,9,9,8,wood);g.cone(x,9.3,z,6,4,roof,8);g.cyl(x,13.4,z,.3,2,gold,6);g.box(x+11,.25,z,14,.5,8,stone);for(let i=0;i<3;i++){g.cyl(x+8+i*4,.25,z+10,1,7,metal,10);g.cyl(x+8+i*4,7.4,z+10,1.1,.5,red,10)}
 }else if(kind==='ugut'){
  g.box(x,.25,z,12,5,10,wood);g.gable(x,5.3,z,12,10,3.8,roof,wood,0);for(let i=0;i<3;i++){g.cyl(x-7+i*7,.25,z+11,.28,5,wood,6);g.box(x-7+i*7,4,z+11,5,.35,5,wood)}g.box(x+11,.25,z+10,14,.3,5,col(0x78949d));g.cyl(x+11,1,z+10,.18,2,wood,6);
 }
}

// ---------- текст-метка над зданием ----------
function labelTex(text,sub,color){
 const c=document.createElement('canvas');c.width=512;c.height=170;const x=c.getContext('2d');
 x.fillStyle='rgba(8,18,26,.88)';x.strokeStyle=color;x.lineWidth=7;
 const r=26,w=504,h=120,X=4,Y=4;x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.closePath();x.fill();x.stroke();
 x.fillStyle=color;x.beginPath();x.moveTo(236,Y+h);x.lineTo(276,Y+h);x.lineTo(256,Y+h+30);x.closePath();x.fill();
 x.textAlign='center';x.fillStyle='#fff';x.font='700 54px Inter,system-ui,sans-serif';x.fillText(text,256,sub?66:84);
 if(sub){x.fillStyle=color;x.font='600 28px Inter,system-ui,sans-serif';x.fillText(sub,256,104)}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
const STATE_COLOR={threat:'#ff5a52',ok:'#46d392',part:'#46d392',lock:'#8b949c',hub:'#5bc0de',quiet:'#8b949c'};

// ---------- сборка ----------
export function buildScene(W,opts={}){
 const scene=new THREE.Scene();
 const refs={};
 // освещение
 refs.hemi=new THREE.HemisphereLight(0xeaf5ff,0x9aafc1,2.25);scene.add(refs.hemi);
 refs.sun=new THREE.DirectionalLight(0xe8f3ff,2.75);refs.sun.castShadow=opts.shadows!==false;
 const sc=refs.sun.shadow.camera;sc.left=-120;sc.right=120;sc.top=120;sc.bottom=-120;sc.near=10;sc.far=420;
 refs.sun.shadow.mapSize.set(opts.shadow||2048,opts.shadow||2048);refs.sun.shadow.bias=-.0006;refs.sun.shadow.normalBias=.5;
 scene.add(refs.sun,refs.sun.target);
 scene.fog=new THREE.Fog(0xdcebf5,235,880);scene.background=new THREE.Color(0xdcebf5);

 // У процедурной геометрии часть граней имеет неодинаковый порядок вершин.
 // DoubleSide не даёт фасадам, склонам и кронам исчезать при смене ракурса.
 const lam=(extra={})=>new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,...extra});
 const add=(geo,mat,cast=true,recv=true)=>{const m=new THREE.Mesh(geo,mat);m.castShadow=cast;m.receiveShadow=recv;scene.add(m);return m};

 // суша со скалистым краем и море
 const sh=new THREE.Shape();W.land.forEach(([x,z],i)=>i?sh.lineTo(x,-z):sh.moveTo(x,-z));
 const lg=new THREE.ExtrudeGeometry(sh,{depth:22,bevelEnabled:false});lg.rotateX(-Math.PI/2);lg.translate(0,-22,0);
 const gt=document.createElement('canvas');gt.width=gt.height=256;const gx=gt.getContext('2d');gx.fillStyle='#e8f1f7';gx.fillRect(0,0,256,256);
 let seed=7;const rr=()=>(seed=(seed*16807)%2147483647)/2147483647;
 for(let i=0;i<260;i++){gx.fillStyle=`rgba(${rr()<.5?'255,255,255':'174,205,224'},.24)`;const s=10+rr()*46;gx.beginPath();gx.ellipse(rr()*256,rr()*256,s,s*.6,rr()*3,0,7);gx.fill()}
 const gtex=new THREE.CanvasTexture(gt);gtex.wrapS=gtex.wrapT=THREE.RepeatWrapping;gtex.colorSpace=THREE.SRGBColorSpace;gtex.anisotropy=4;gtex.repeat.set(1/110,1/110);
 const ground=new THREE.Mesh(lg,[new THREE.MeshLambertMaterial({map:gtex,side:THREE.DoubleSide}),new THREE.MeshLambertMaterial({color:0x9aafc1,side:THREE.DoubleSide})]);ground.receiveShadow=true;scene.add(ground);
 refs.groundMat=ground.material[0];
 const sea=new THREE.Mesh(new THREE.PlaneGeometry(9000,9000),new THREE.MeshLambertMaterial({color:0xb8d9ec}));sea.rotation.x=-Math.PI/2;sea.position.set(1100,-12,770);scene.add(sea);refs.sea=sea;

 // дороги, река, мосты
 const road=new B(),line=new B(),river=new B(),banks=new B();
 const ASPH=col(0x465564),SHOULD=col(0xe7f0f6),WHITE=col(0xf8fcff),YEL=col(0xdce9f2);
 banks.ribbon(W.river,RIVER_W+18,.035,col(0xf5fbff));banks.ribbon(W.river,RIVER_W+5,.045,col(0xc8dce9));river.ribbon(W.river,RIVER_W,.065,col(0xb9e3f2));
 // Холодные прожилки и длинные трещины под поверхностью замёрзшей реки.
 const ice=new B();for(let i=8;i<W.river.length-8;i+=19){const a=W.river[i],b=W.river[Math.min(W.river.length-1,i+5)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l;const pts=[[a[0]-nx*7,a[1]-nz*7],[a[0]+dx*.35+nx*1,a[1]+dz*.35+nz*1],[a[0]+dx*.7-nx*4,a[1]+dz*.7-nz*4],[b[0]+nx*6,b[1]+nz*6]];ice.ribbon(pts,.22,.105,col(0xeafaff));} 
 for(const h of W.hw){
  road.ribbon(h.pts,HWAY_W+2.4,.04,SHOULD);road.ribbon(h.pts,HWAY_W,.07,ASPH);
  const L=[],R=[];for(let i=0;i<h.pts.length;i++){const a=h.pts[Math.max(0,i-1)],b=h.pts[Math.min(h.pts.length-1,i+1)];let dx=b[0]-a[0],dz=b[1]-a[1];const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;L.push([h.pts[i][0]-dz*(HWAY_W/2-.7),h.pts[i][1]+dx*(HWAY_W/2-.7)]);R.push([h.pts[i][0]+dz*(HWAY_W/2-.7),h.pts[i][1]-dx*(HWAY_W/2-.7)])}
  line.ribbon(L,.32,.09,WHITE);line.ribbon(R,.32,.09,WHITE);
  for(let i=1;i<h.pts.length;i+=2){const a=h.pts[i-1],b=h.pts[Math.min(h.pts.length-1,i)];if(i%4<2)line.ribbon([a,b],.34,.09,YEL)}
 }
  // Загородный ландшафт: поля, лесные островки, линии электропередачи
  // и небольшие фермерские постройки. Всё вынесено за обочину и из городских кварталов.
  const countryside=new B(),powerlines=new B(),fieldRows=new B();
  const scenicRand=(n)=>{const q=Math.sin(n*91.73+17.31)*43758.5453;return q-Math.floor(q)};
  const outsideTown=(x,z,pad=30)=>!W.towns.some(t=>x>t.x0-pad&&x<t.x1+pad&&z>t.z0-pad&&z<t.z1+pad);
  let scenicIndex=0;
  for(const h of W.hw){
   let distance=0,nextFeature=105;
   for(let i=1;i<h.pts.length;i++){
    const a=h.pts[i-1],b=h.pts[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1;
    const nx=-dz/len,nz=dx/len;
    while(distance+len>=nextFeature){
     const t=(nextFeature-distance)/len,x=a[0]+dx*t,z=a[1]+dz*t,side=scenicRand(++scenicIndex)>.5?1:-1;
     const px=x+nx*side*(58+scenicRand(scenicIndex+9)*35),pz=z+nz*side*(58+scenicRand(scenicIndex+9)*35);
     if(outsideTown(px,pz,48)){
      const type=scenicRand(scenicIndex+21);
      if(type<.38){
       // Небольшая роща с естественным разбросом высоты и размеров.
       const count=4+Math.floor(scenicRand(scenicIndex+3)*5);
       for(let k=0;k<count;k++){
        const tx=px+(scenicRand(scenicIndex*11+k)-.5)*27,tz=pz+(scenicRand(scenicIndex*17+k)-.5)*27;
        const r=1.8+scenicRand(scenicIndex*23+k)*1.5,hh=4.2+scenicRand(scenicIndex*31+k)*2.8;
        countryside.cyl(tx,.05,tz,.28,.9,col(0x76583b),6);
        countryside.cone(tx,hh*.25,tz,r,hh*.55,col(k%2?0x397d42:0x477f3e),7);
        countryside.cone(tx,hh*.55,tz,r*.72,hh*.48,col(k%2?0x4b9148:0x5b9b4b),7);
       }
      }else if(type<.62){
       // Поля с бороздами, оградой и небольшим сараем.
       const ang=Math.atan2(dz,dx),fw=30+scenicRand(scenicIndex+4)*20,fd=22+scenicRand(scenicIndex+5)*18;
       countryside.flat(px-fw/2,pz-fd/2,px+fw/2,pz+fd/2,.035,col(scenicRand(scenicIndex+6)>.5?0x9b9b58:0xb2a16a));
       for(let row=-3;row<=3;row++)fieldRows.ribbon([[px-fw/2,pz+row*2.7],[px+fw/2,pz+row*2.7]],.12,.06,col(0x777747));
       countryside.box(px+fw*.3,.1,pz+fd*.3,8,3.8,7,col(0xb7a184));
       countryside.gable(px+fw*.3,3.9,pz+fd*.3,8,7,2.2,col(0x75463a),col(0x9e8d75),0);
      }else if(type<.82){
       // Небольшой пруд с камышом.
       countryside.cyl(px,.04,pz,7,.08,col(0x4b8290),14,6);
       for(let k=0;k<8;k++){const a0=k*Math.PI/4,rx=px+Math.cos(a0)*8,rz=pz+Math.sin(a0)*8;countryside.cyl(rx,.1,rz,.18,1.1,col(0x78844b),5)}
      }else{
       // Одинокий домик у дороги с подъездной площадкой.
       countryside.flat(px-10,pz-8,px+10,pz+8,.04,col(0x88877b));
       countryside.box(px,.15,pz,10,4.2,8,col(0xd0bea0));
       countryside.gable(px,4.35,pz,10,8,2.5,col(0x75483a),col(0xb9a78f),0);
      }
     }
     nextFeature+=115+scenicRand(scenicIndex+37)*65;
    }
    distance+=len;
   }
  }
  // Электроопоры небольшими группами вдоль отдельных участков трассы.
  let poleDistance=0,nextPole=155;
  for(const h of W.hw){
   let carried=0;
   for(let i=1;i<h.pts.length;i++){
    const a=h.pts[i-1],b=h.pts[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1,nx=-dz/len,nz=dx/len;
    while(carried+len>=nextPole){
     const t=(nextPole-carried)/len,side=(Math.floor(nextPole/155)%2?1:-1),x=a[0]+dx*t+nx*side*19,z=a[1]+dz*t+nz*side*19;
     if(outsideTown(x,z,24)){
      powerlines.cyl(x,.1,z,.22,8,col(0x765f43),6);
      powerlines.box(x,7.2,z,4.8,.22,.24,col(0x765f43));
      powerlines.cyl(x-1.8,7.1,z,.07,.45,col(0x4a4b4b),5);
      powerlines.cyl(x+1.8,7.1,z,.07,.45,col(0x4a4b4b),5);
     }
     nextPole+=155;
    }
    carried+=len;
   }
  }
  add(countryside.geo(),lam());
  add(powerlines.geo(),lam());
  add(fieldRows.geo(),lam());

  // Придорожная жизнь между городами: кустарники и информационные щиты.
  const roadside=new B(),signs=new B();
  const roadsideSeed=(n)=>{let x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
  let roadMark=0;
  for(const h of W.hw)for(let i=1;i<h.pts.length;i++){
   const a=h.pts[i-1],b=h.pts[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1;
   const nx=-dz/len,nz=dx/len,steps=Math.floor(len/30);
   for(let j=0;j<steps;j++){
    const t=(j+.5)/Math.max(1,steps),x=a[0]+dx*t,z=a[1]+dz*t,seed=roadsideSeed(++roadMark);
    if(seed<.34){
     const side=seed<.17?-1:1,px=x+nx*side*(11+seed*8),pz=z+nz*side*(11+seed*8),r=1.1+seed*1.8;
     roadside.cyl(px,.5,pz,r,.9,col(0x687d48),7);
     roadside.cone(px,1.15,pz,r*.75,1.3,col(0x536e3c),6);
    } else if(seed>.56&&seed<.72){
     // Небольшие группы деревьев создают ориентиры на длинных перегонах.
     const side=seed<.64?-1:1,px=x+nx*side*20,pz=z+nz*side*20;
     for(let q=0;q<3;q++){
      const tx=px+nx*(q-1)*4+(q===1?dx/len*2:0),tz=pz+nz*(q-1)*4+(q===1?dz/len*2:0),h=5+roadsideSeed(roadMark+q)*2.5,r=1.5+roadsideSeed(roadMark+q+9)*.8;
      roadside.cyl(tx,h*.22,tz,.32,h*.44,col(0x76543b),6);
      roadside.cone(tx,h*.42,tz,r,h*.62,col(q===1?0x365d3c:0x456b43),7);
     }
    } else if(seed>.82){
     const side=seed>.91?-1:1,px=x+nx*side*14,pz=z+nz*side*14;
     signs.cyl(px-.9,1.45,pz,.09,2.9,col(0x555d63),6);
     signs.cyl(px+.9,1.45,pz,.09,2.9,col(0x555d63),6);
     signs.box(px,2.65,pz,3.8,1.35,.18,col(seed>.95?0x315d70:0x315b45));
     signs.box(px,2.65,pz-.105,.12,.82,.025,col(0xe9e5d7));
    }
   }
  }
  add(roadside.geo(),lam());
  add(signs.geo(),lam());
  // Плавные въезды в города: небольшие расширенные асфальтовые горловины
  // соединяют край шоссе с первой городской улицей без резкого визуального обрыва.
  const townEntries=new B();
  for(const h of W.hw){
   for(const endIndex of [0,h.pts.length-1]){
    const p0=h.pts[endIndex],p1=h.pts[endIndex===0?1:h.pts.length-2];
    let dx=p0[0]-p1[0],dz=p0[1]-p1[1],l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
    const town=W.towns.reduce((best,t)=>Math.hypot(t.cx-p0[0],t.cz-p0[1])<Math.hypot(best.cx-p0[0],best.cz-p0[1])?t:best,W.towns[0]);
    if(Math.hypot(town.cx-p0[0],town.cz-p0[1])<town.w+town.h+100){
     const width=STREET+2.5;
     const pA=[p0[0]-dx*5,p0[1]-dz*5],pB=[p0[0]+dx*10,p0[1]+dz*10];
     townEntries.ribbon([pA,p0,pB],width,.075,ASPH);
     // Светлая обочина визуально сводится к городской улице.
     townEntries.ribbon([pA,p0,pB],width+2.2,.045,SHOULD);
     townEntries.ribbon([pA,p0,pB],width,.078,ASPH);
     townEntries.cyl(p0[0],.08,p0[1],5.8,.035,col(0x777b77),16);
    }
   }
  }
  add(townEntries.geo(),lam());

  // Небольшие точки отдыха и придорожные сервисы — появляются по маршрутам,
  // достаточно далеко от полотна, чтобы не перекрывать движение.
  const amenities=new B();
  let siteIndex=0;
  for(const h of W.hw){
   let carried=0,nextSite=290;
   for(let i=1;i<h.pts.length;i++){
    const a=h.pts[i-1],b=h.pts[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1;
    const nx=-dz/len,nz=dx/len;
    while(carried+len>=nextSite){
     const t=(nextSite-carried)/len,x=a[0]+dx*t,z=a[1]+dz*t,side=siteIndex%2?1:-1;
     const px=x+nx*side*31,pz=z+nz*side*31;
     amenities.flat(px-15,pz-11,px+15,pz+11,.08,col(0x77796f));
     if(siteIndex%3===0){
      // Заправка: навес, колонны, топливные колонки и небольшое здание.
      amenities.box(px+7,.15,pz,12,4.2,8,col(0xc9bda4));
      amenities.box(px+7,4.4,pz,13,.55,9,col(0x315d70));
      amenities.box(px-5,4.2,pz,13,.55,10,col(0xd8d5c9));
      for(const ox of[-10,-1])for(const oz of[-3.5,3.5])amenities.cyl(px+ox,0,pz+oz,.22,4.1,col(0x69737a),7);
      amenities.box(px-5,.15,pz-1.5,1.1,1.35,.9,col(0xe4e6df));
      amenities.box(px-5,.15,pz+1.5,1.1,1.35,.9,col(0xe4e6df));
      amenities.box(px+7,4.9,pz,5,.25,1.4,col(0xf0c64a));
     }else if(siteIndex%3===1){
      // Придорожное кафе и навес со столиками.
      amenities.box(px+5,.15,pz,13,4.6,9,col(0xd7c3a0));
      amenities.box(px+5,4.9,pz,14,.55,10,col(0x8c4938));
      amenities.box(px-7,3.8,pz,12,.45,9,col(0x536e78));
      for(const ox of[-12,-2])for(const oz of[-3.5,3.5])amenities.cyl(px+ox,0,pz+oz,.18,3.8,col(0x555d63),7);
      amenities.box(px-7,.55,pz,3,.45,1.2,col(0x9b7955));
      amenities.box(px-7,.55,pz+5,3,.45,1.2,col(0x9b7955));
     }else{
      // Остановка/смотровая площадка с ограждением и лавками.
      amenities.box(px,.2,pz,20,.4,12,col(0xb7b5aa));
      amenities.box(px,1.1,pz-5,15,1.8,.35,col(0x52636c));
      amenities.box(px-8,.65,pz+3,4,.45,1.1,col(0x9b7955));
      amenities.box(px+8,.65,pz+3,4,.45,1.1,col(0x9b7955));
      amenities.cyl(px-8,0,pz-5,.18,2.4,col(0x555d63),7);
      amenities.cyl(px+8,0,pz-5,.18,2.4,col(0x555d63),7);
     }
     siteIndex++;nextSite+=420;
    }
    carried+=len;
   }
  }
  add(amenities.geo(),lam());


 for(const b of W.bridges){
  const h=b.L/2;road.ribbon([[b.x-b.dx*h,b.z-b.dz*h],[b.x+b.dx*h,b.z+b.dz*h]],HWAY_W+2.6,.065,col(0xc4c1b8));
 }
 for(const s of W.streets)road.ribbon([[s.ax,s.az],[s.bx,s.bz]],STREET,.06,ASPH);
 // разметка улиц: пунктир вне перекрёстков
 const T=id=>W.towns.find(t=>t.id===id);
 for(const s of W.streets){
  const t=T(s.t),len=Math.hypot(s.bx-s.ax,s.bz-s.az),ux=(s.bx-s.ax)/len,uz=(s.bz-s.az)/len;
  const cuts=[];const n=s.v?t.rows:t.cols;for(let k=0;k<=n;k++)cuts.push(5+k*(STREET+BLOCK));
  for(let p=0;p<len-4;p+=7){const q=p+3.6;if(cuts.some(c=>q>c-7&&p<c+7))continue;line.ribbon([[s.ax+ux*p,s.az+uz*p],[s.ax+ux*q,s.az+uz*q]],.3,.09,WHITE)}
 }
 for(const c of W.cross)for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]])for(let k=-3;k<=3;k++){
  const px=c.x+dx*8.2,pz=c.z+dz*8.2;
  if(dx)line.flat(px-1.9,pz+k*1.35-.38,px+1.9,pz+k*1.35+.38,.09,WHITE);else line.flat(px+k*1.35-.38,pz-1.9,px+k*1.35+.38,pz+1.9,.09,WHITE);
 }
 const rm=(g,mat)=>{const m=new THREE.Mesh(g.geo(),mat);m.receiveShadow=true;scene.add(m);return m};
 rm(banks,lam({polygonOffset:true,polygonOffsetFactor:-1}));rm(ice,lam({polygonOffset:true,polygonOffsetFactor:-3}));
 refs.water=rm(river,new THREE.MeshLambertMaterial({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-2}));
 rm(road,lam({polygonOffset:true,polygonOffsetFactor:-3}));rm(line,lam({polygonOffset:true,polygonOffsetFactor:-4}));

 // кварталы, газоны, заборы, здания
 const G=new B(),Wn=new B(),Lh=new B();
 const pav=col(0xdce7ef);
 const lawns=[0xdce8f0,0xe8f1f7,0xd3e2ed];
 W.blocks.forEach((b,i)=>{G.box(b.x,0,b.z,b.s,.25,b.s,pav);G.box(b.x,.25,b.z,b.s-4,.06,b.s-4,col(lawns[i%3]))});
 for(const p of W.parks){G.cyl(p.x,.3,p.z,3.4,.7,col(0xd8d2c4),14);G.cyl(p.x,.9,p.z,2.7,.15,col(0x4ea6ea),14);G.cyl(p.x,.9,p.z,.5,2.4,col(0xe9e4d6),8);G.box(p.x,.3,p.z,2,.05,36,col(0xd9d0b8));G.box(p.x,.3,p.z,36,.05,2,col(0xd9d0b8))}
 for(const f of W.fences)G.box(f.x,.3,f.z,f.w,1.1,f.d,col(f.c));
 for(const b of W.buildings)house(G,Wn,b);
 for(const g of Object.values(W.goals))landmark(G,Wn,g.kind,g.bx,g.bz,g.id);
 const sights=new B();for(const p of W.sights||[])townLandmark(sights,p.x,p.z,p.kind);
 for(const c of W.parked){const k=col(c.c),w=c.h?4.4:2.1,d=c.h?2.1:4.4;G.box(c.x,.3,c.z,w,.9,d,k);G.box(c.x,1.2,c.z,c.h?2.3:1.8,.75,c.h?1.8:2.3,[.16,.2,.26]);G.box(c.x,1.95,c.z,c.h?2.1:1.6,.1,c.h?1.6:2.1,k)}
 for(const l of W.lamps){G.cyl(l.x,.3,l.z,.14,6.2,col(0x555d65),6);Lh.box(l.x,6.3,l.z,.9,.3,.9,[1,1,1])}
 add(sights.geo(),lam());
 refs.cityMesh=add(G.geo(),lam());
 refs.winMat=new THREE.MeshBasicMaterial({vertexColors:true,color:0x9ec9ee,polygonOffset:true,polygonOffsetFactor:-2,side:THREE.DoubleSide});scene.add(new THREE.Mesh(Wn.geo(),refs.winMat));
 refs.lampMat=new THREE.MeshBasicMaterial({vertexColors:true,color:0xdfe6ea,side:THREE.DoubleSide});scene.add(new THREE.Mesh(Lh.geo(),refs.lampMat));

 // деревья: хвойные и лиственные, по экземплярам
 const pine=new B(),leaf=new B();
 pine.cyl(0,0,0,.35,1.8,col(0x665b52),5);pine.cone(0,1.6,0,2.35,3.2,col(0x527b83),7);pine.cone(0,3.6,0,1.85,3,col(0x638d98),7);pine.cone(0,5.4,0,1.25,2.8,col(0x789eaa),7);
 // Белые снежные шапки на каждом ярусе хвои.
 pine.cone(0,2.05,0,2.05,2.8,col(0xf4f9fc),7);pine.cone(0,4.05,0,1.62,2.55,col(0xf8fcff),7);pine.cone(0,5.85,0,1.08,2.3,col(0xffffff),7);
 leaf.cyl(0,0,0,.4,2.4,col(0x665b52),5);leaf.cyl(0,2.2,0,2.2,.1,col(0xf3f8fc),7,1.2);leaf.cyl(0,2.3,0,2.5,2.4,col(0xe8f1f7),7,1.5);leaf.cone(0,4.6,0,1.6,1.6,col(0xf8fbff),7);
 const pines=W.trees.filter(t=>t.tint<.62),leafs=W.trees.filter(t=>t.tint>=.62);
 const inst=(geo,list)=>{const m=new THREE.InstancedMesh(geo,lam(),Math.max(1,list.length));m.castShadow=true;m.receiveShadow=true;const o=new THREE.Object3D(),c=new THREE.Color();
  list.forEach((t,i)=>{o.position.set(t.x,.1,t.z);o.rotation.y=t.tint*40;o.scale.setScalar(t.s*(1.05+t.tint*.25));o.updateMatrix();m.setMatrixAt(i,o.matrix);c.setHSL(.55+(t.tint-.5)*.025,.16,.91+t.tint*.06);m.setColorAt(i,c)});
  m.count=list.length;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.frustumCulled=false;scene.add(m)};
 inst(pine.geo(),pines);inst(leaf.geo(),leafs);

 // перила мостов
 const rail=new B();
 for(const b of W.bridges){
  const nxx=-b.dz,nzz=b.dx,y=.1,hgt=1.1,w=.7,k=col(0xe7ebee),hl=b.L/2;
  for(const sd of[-1,1]){
   const cx=b.x+nxx*5.3*sd,cz=b.z+nzz*5.3*sd,P=(px,pz,t)=>[px+nxx*w/2*t,pz+nzz*w/2*t];
   const a0=[cx-b.dx*hl,cz-b.dz*hl],e0=[cx+b.dx*hl,cz+b.dz*hl];
   const p0=P(a0[0],a0[1],1),p1=P(a0[0],a0[1],-1),q0=P(e0[0],e0[1],1),q1=P(e0[0],e0[1],-1);
   rail.quadN([p0[0],y+hgt,p0[1]],[q0[0],y+hgt,q0[1]],[q1[0],y+hgt,q1[1]],[p1[0],y+hgt,p1[1]],[0,1,0],k);
   rail.quadN([p0[0],y,p0[1]],[q0[0],y,q0[1]],[q0[0],y+hgt,q0[1]],[p0[0],y+hgt,p0[1]],[nxx,0,nzz],k);
   rail.quadN([p1[0],y,p1[1]],[q1[0],y,q1[1]],[q1[0],y+hgt,q1[1]],[p1[0],y+hgt,p1[1]],[-nxx,0,-nzz],k);
   for(let i=0;i<=Math.floor(b.L/8);i++){const t=-hl+i*8;rail.box(cx+b.dx*t,y,cz+b.dz*t,.9,hgt+.3,.9,col(0xb9c0c6))}
  }
 }
 add(rail.geo(),lam());

 // ----- улучшенная модель автомобиля игрока: кроссовер службы киберреагирования -----
 const car=new THREE.Group(),bodyG=new B(),glassG=new B(),trimG=new B(),lampG=new B();
 const body=col(0x173247),bodyHi=col(0x244b61),accent=col(0x20c6c8),dark=col(0x111a22),glass=col(0x79b9ce),silver=col(0xaebbc4);
 // Низкий корпус, выраженный капот, задняя часть и высокий салон.
 bodyG.box(0,.62,0,2.12,.72,4.75,body);
 bodyG.box(0,1.02,1.38,1.98,.32,1.75,bodyHi);
 bodyG.box(0,1.0,-1.68,1.98,.38,1.18,bodyHi);
 bodyG.box(0,1.38,-.22,1.82,.9,2.35,body);
 bodyG.box(0,1.88,-.22,1.72,.12,2.2,dark);
 // Стёкла кабины и стойки.
 glassG.box(0,1.48,1.0,1.62,.58,.09,glass);
 glassG.box(0,1.48,-1.39,1.58,.55,.09,glass);
 for(const side of[-1,1]){
  glassG.box(side*.916,1.48,-.25,.075,.55,1.72,glass);
  trimG.box(side*1.075,.78,0,.055,.12,3.8,accent);
  trimG.box(side*1.075,1.02,-.6,.06,.09,.38,silver);
  trimG.box(side*1.075,1.02,.52,.06,.09,.38,silver);
  trimG.box(side*.72,2.0,-.25,.08,.08,2.5,silver);
 }
 // Бамперы, решётка, защита днища и световые элементы.
 trimG.box(0,.48,2.39,2.08,.24,.18,dark);
 trimG.box(0,.82,2.405,.92,.28,.08,dark);
 trimG.box(0,.54,-2.39,2.04,.22,.16,dark);
 trimG.box(0,.34,0,1.65,.12,3.65,silver);
 lampG.box(.69,.94,2.42,.46,.24,.09,[1,.92,.66]);
 lampG.box(-.69,.94,2.42,.46,.24,.09,[1,.92,.66]);
 lampG.box(.76,.7,-2.405,.38,.2,.08,[1,.16,.12]);
 lampG.box(-.76,.7,-2.405,.38,.2,.08,[1,.16,.12]);
 // Тонкая бирюзовая полоса и маркировка службы.
 trimG.box(0,1.04,-.2,1.92,.075,.14,accent);
 trimG.box(0,2.0,-.2,.9,.07,1.05,accent);
 car.add(new THREE.Mesh(bodyG.geo(),lam()));
 car.add(new THREE.Mesh(glassG.geo(),new THREE.MeshPhongMaterial({vertexColors:true,transparent:true,opacity:.78,shininess:85,side:THREE.DoubleSide})));
 car.add(new THREE.Mesh(trimG.geo(),lam()));
 car.add(new THREE.Mesh(lampG.geo(),new THREE.MeshBasicMaterial({vertexColors:true})));
 // Колёса с резиной, дисками и ступицами.
 car.wheels=[];
 for(const[x,z]of[[1.08,1.42],[-1.08,1.42],[1.08,-1.42],[-1.08,-1.42]]){
  const wheel=new THREE.Group();
  const tire=new THREE.Mesh(new THREE.CylinderGeometry(.49,.49,.34,18),new THREE.MeshStandardMaterial({color:0x10151a,roughness:.92}));
  tire.rotation.z=Math.PI/2;wheel.add(tire);
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(.27,.27,.365,12),new THREE.MeshStandardMaterial({color:0x9aa8b1,metalness:.72,roughness:.32}));
  rim.rotation.z=Math.PI/2;wheel.add(rim);
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.105,.105,.38,12),new THREE.MeshStandardMaterial({color:0x263946,metalness:.65,roughness:.3}));
  hub.rotation.z=Math.PI/2;wheel.add(hub);
  wheel.position.set(x,.49,z);wheel.castShadow=true;car.add(wheel);car.wheels.push(wheel);
 }
 // Компактная световая панель на крыше.
 const beaconBase=new THREE.Mesh(new THREE.BoxGeometry(.78,.12,.34),new THREE.MeshStandardMaterial({color:0x17232d,metalness:.25,roughness:.5}));
 beaconBase.position.set(0,2.04,-.2);car.add(beaconBase);
 refs.beaconA=new THREE.MeshBasicMaterial({color:0x2a6fff});refs.beaconB=new THREE.MeshBasicMaterial({color:0xff3b30});
 const ba=new THREE.Mesh(new THREE.BoxGeometry(.3,.18,.3),refs.beaconA),bb=new THREE.Mesh(new THREE.BoxGeometry(.3,.18,.3),refs.beaconB);
 ba.position.set(-.2,2.18,-.2);bb.position.set(.2,2.18,-.2);car.add(ba,bb);
 // Фары дальнего света активируются ночью.
 refs.head=[];for(const x of[.68,-.68]){const sp=new THREE.SpotLight(0xfff1c9,0,105,.55,.48,1.1);sp.position.set(x,1,2.35);sp.target.position.set(x*.6,.1,28);car.add(sp,sp.target);refs.head.push(sp)}
 car.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
 scene.add(car);refs.car=car;
 refs.tailMat=new THREE.MeshBasicMaterial({color:0xff3b30});
 // ----- метки дел -----
 const marks={};
 const mats=new Map();
 for(const g of Object.values(W.goals)){
  const grp=new THREE.Group();grp.position.set(g.x,0,g.z);scene.add(grp);
  const ring=new THREE.Mesh(new THREE.RingGeometry(g.r-1.1,g.r,56),new THREE.MeshBasicMaterial({color:0xff5a52,transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.2;grp.add(ring);
  const disc=new THREE.Mesh(new THREE.CircleGeometry(g.r-1.1,40),new THREE.MeshBasicMaterial({color:0xff5a52,transparent:true,opacity:.12,side:THREE.DoubleSide,depthWrite:false}));disc.rotation.x=-Math.PI/2;disc.position.y=.18;grp.add(disc);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(3.4,3.4,70,16,1,true),new THREE.MeshBasicMaterial({color:0xff5a52,transparent:true,opacity:.14,side:THREE.DoubleSide,depthWrite:false,fog:false}));beam.position.y=35;grp.add(beam);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthTest:false,fog:false}));sp.scale.set(26,8.6,1);sp.renderOrder=20;
  const top={hub:30,office:24,boiler:36,water:30,hospital:26,shop:22,farm:24,derrick:46,mast:62}[g.kind]||26;
  const arrow=new THREE.Mesh(new THREE.ConeGeometry(2.2,4.4,4),new THREE.MeshBasicMaterial({color:0xff5a52,depthTest:false,fog:false}));arrow.rotation.x=Math.PI;arrow.renderOrder=21;
  const hx=g.bx-g.x,hz=g.bz-g.z; // метка висит над зданием, а кольцо лежит на улице
  sp.position.set(hx,top+11,hz);arrow.position.set(hx,top+3,hz);grp.add(sp,arrow);
  marks[g.id]={g,grp,ring,disc,beam,sp,arrow,top,key:''};
 }
 refs.marks=marks;refs.mats=mats;
 // состояние меток: {id:{st,label}}
 refs.setStates=(st)=>{
  for(const id in marks){
   const m=marks[id],s=st[id]||{st:'quiet',label:m.g.name},key=s.st+'|'+s.label+'|'+(s.sub||'');
   if(m.key===key)continue;m.key=key;
   const hex=STATE_COLOR[s.st]||'#8b949c';
   if(m.sp.material.map)m.sp.material.map.dispose();
   m.sp.material.map=labelTex(s.label,s.sub,hex);m.sp.material.needsUpdate=true;
   for(const o of[m.ring,m.disc,m.beam,m.arrow])o.material.color.set(hex);
   m.beam.visible=s.st==='threat';m.disc.visible=s.st!=='lock';m.ring.visible=true;
   m.ring.material.opacity=s.st==='lock'?.35:.85;
  }
 };
 refs.animate=(t,sel)=>{
  for(const id in marks){const m=marks[id],k=.5+.5*Math.sin(t*3+m.g.x),hx=m.g.bx-m.g.x,hz=m.g.bz-m.g.z;
   m.arrow.position.y=m.top+3+Math.sin(t*3+m.g.z)*.9;m.arrow.rotation.y=t*1.6;
   m.ring.scale.setScalar(1+.025*k+(id===sel?.05:0));m.disc.material.opacity=(id===sel?.22:.11)+.05*k;void hx;void hz}
  refs.beaconA.color.setHex(Math.floor(t*6)%2?0x2a6fff:0x0a1a40);refs.beaconB.color.setHex(Math.floor(t*6)%2?0x40100c:0xff3b30);
 };

 // ----- день и ночь -----
 refs.setNight=(n)=>{
  const sky=n?0x0b1626:0xcfe6f7;
  scene.background.setHex(sky);scene.fog.color.setHex(sky);scene.fog.near=n?120:260;scene.fog.far=n?620:980;
  refs.hemi.color.setHex(n?0x5d7fb8:0xdcecff);refs.hemi.groundColor.setHex(n?0x1a2433:0x9aafc1);refs.hemi.intensity=n?.95:2.1;
  refs.sun.color.setHex(n?0x7f9ee0:0xfff0d2);refs.sun.intensity=n?.9:2.9;
  refs.winMat.color.setHex(n?0xffd27a:0x9ec9ee);refs.lampMat.color.setHex(n?0xfff0b0:0xdfe6ea);refs.tailMat.color.setHex(n?0xff2a1a:0x8a1a14);
  refs.sea.material.color.setHex(n?0x17334a:0xb8d9ec);
  for(const s of refs.head)s.intensity=n?70:0;
  refs.night=n;
 };
 refs.setNight(!!opts.night);
 return{scene,refs,car};
}
