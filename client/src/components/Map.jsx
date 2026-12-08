import {useEffect,useMemo,useRef,useState} from 'react';
import {SETTLEMENTS,ROADS,LAND,RIVER,MAP_CASES,MAP_KEYS,STORY_ORDER,MAP_STORY,KMH,KM_PER_UNIT,ISO_W,ISO_H,ROAD_SEGS,RIVER_SEGS,distSeg,inLand,findRoute,driveStep,locate} from '../../../shared/map.js';
import {hashStr} from '../../../shared/scenario.js';

// изометрия: x уходит вправо-вниз, y влево-вниз, z вверх
const CW=ISO_W,CH=ISO_H;
const P=(x,y,z=0)=>[(x-y)*CW,(x+y)*CH-z];
const pt=(a)=>a.map(n=>n.toFixed(1)).join(',');
const poly=(pts)=>pts.map(p=>pt(p)).join(' ');
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// параллелепипед: верх и две видимые стороны
function Box({x,y,w,d,h,z=0,tone='house',k}){
 const t=[P(x,y,z+h),P(x+w,y,z+h),P(x+w,y+d,z+h),P(x,y+d,z+h)];
 const l=[P(x,y+d,z+h),P(x+w,y+d,z+h),P(x+w,y+d,z),P(x,y+d,z)];
 const r=[P(x+w,y,z+h),P(x+w,y+d,z+h),P(x+w,y+d,z),P(x+w,y,z)];
 return <g className={'bx tn-'+tone} key={k}><polygon className="fl" points={poly(l)}/><polygon className="fr" points={poly(r)}/><polygon className="ft" points={poly(t)}/></g>;
}
const Landmark=({s})=>{
 const {x,y,kind}=s;
 switch(kind){
  case 'boiler':return <g><Box x={x-1.4} y={y-1} w={2.8} d={2} h={13} tone="brick"/><Box x={x+1.5} y={y-.4} w={.8} d={.8} h={42} tone="brick"/><Box x={x+1.5} y={y-.4} w={.8} d={.8} h={3} z={42} tone="white"/>
   <g className="smoke">{[0,1,2].map(i=><circle key={i} r={5+i*2} cx={P(x+1.9,y,48)[0]+i*5} cy={P(x+1.9,y,48)[1]-i*10} style={{animationDelay:i*.9+'s'}}/>)}</g></g>;
  case 'water':return <g><Box x={x-.4} y={y-.4} w={.8} d={.8} h={26} tone="dark"/><Box x={x-1.3} y={y-1.3} w={2.6} d={2.6} h={10} z={26} tone="blue"/><Box x={x-1.6} y={y+1.2} w={3.2} d={2} h={8} tone="house"/></g>;
  case 'hospital':return <g><Box x={x-2} y={y-1.4} w={4} d={2.8} h={18} tone="white"/><Box x={x-.2} y={y-1} w={.4} d={2} h={1} z={18} tone="red"/><Box x={x-.9} y={y-.2} w={1.8} d={.4} h={1} z={18} tone="red"/><Box x={x+2.4} y={y+.4} w={1.6} d={1.4} h={8} tone="house"/></g>;
  case 'shop':return <g><Box x={x-1.8} y={y-1.2} w={3.6} d={2.4} h={11} tone="house"/><Box x={x+2.2} y={y-.1} w={.3} d={.3} h={30} tone="dark"/><Box x={x+1.4} y={y-.5} w={1.9} d={1.1} h={5} z={30} tone="amber"/></g>;
  case 'farm':return <g><Box x={x-3} y={y-2} w={5} d={1.5} h={7} tone="glass"/><Box x={x-3} y={y} w={5} d={1.5} h={7} tone="glass"/><Box x={x+2.4} y={y-1} w={1.6} d={1.6} h={14} tone="house"/></g>;
  case 'derrick':{const b=[[x-.9,y-.9],[x+.9,y-.9],[x+.9,y+.9],[x-.9,y+.9]].map(p=>P(p[0],p[1])),a=P(x,y,58);return <g><Box x={x-3.4} y={y-1.6} w={1.8} d={1.8} h={7} tone="dark"/><Box x={x+2} y={y+.2} w={2.6} d={1.6} h={5} tone="house"/>
   <g className="lat">{b.map((p,i)=><line key={i} x1={p[0]} y1={p[1]} x2={a[0]} y2={a[1]}/>)}{[14,28,42].map(z=>{const q=[[x-.9+z/80,y-.9+z/80],[x+.9-z/80,y-.9+z/80],[x+.9-z/80,y+.9-z/80],[x-.9+z/80,y+.9-z/80]].map(p=>P(p[0],p[1],z));return <polygon key={z} points={poly(q)}/>})}</g></g>}
  case 'mast':return <g><Box x={x-1.4} y={y-1} w={2.4} d={1.8} h={9} tone="house"/><Box x={x+1.8} y={y} w={.35} d={.35} h={64} tone="dark"/><circle className="blink" cx={P(x+1.9,y+.1,66)[0]} cy={P(x+1.9,y+.1,66)[1]} r="3"/>
   <line className="lat" x1={P(x+1.8,y,50)[0]-14} y1={P(x+1.8,y,50)[1]} x2={P(x+1.8,y,50)[0]+14} y2={P(x+1.8,y,50)[1]}/></g>;
  case 'office':return <g><Box x={x-1.6} y={y-1.2} w={3.2} d={2.4} h={24} tone="glass"/><Box x={x+2} y={y-.6} w={1.6} d={1.6} h={8} tone="house"/></g>;
  default:return null;
 }
};

function houses(s){
 const r=rng(hashStr(s.id)),tall=s.hub,pop=s.pop||0;
 const n=s.hub?13:Math.max(3,Math.min(s.kind?8:9,Math.round(2+Math.log2(Math.max(60,pop)/60))));
 const out=[];
 for(let i=0;i<n;i++){
  const a=i*2.399+r()*.6,rad=(s.hub?2.6:s.kind?3.4:1.2)+Math.sqrt(i)*(s.hub?1.1:.8);
  const w=.9+r()*.9,d=.9+r()*.9,h=tall?14+r()*Math.min(44,i*4+10):5+r()*7;
  out.push({x:s.x+Math.cos(a)*rad*1.25-w/2,y:s.y+Math.sin(a)*rad-d/2,w,d,h,tone:tall&&h>32?'glass':'house'});
 }
 return out.sort((p,q)=>(p.x+p.y)-(q.x+q.y));
}

const smooth=(pts)=>{ // сглаженная ломаная
 const p=pts.map(q=>P(q[0],q[1]));let d=`M${pt(p[0])}`;
 for(let i=1;i<p.length-1;i++){const m=[(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2];d+=`Q${pt(p[i])} ${pt(m)}`}
 return d+`L${pt(p[p.length-1])}`;
};
function buildWorld(){
 const r=rng(20261207),trees=[];
 for(let i=0;i<900&&trees.length<230;i++){
  const x=r()*100,y=r()*70;
  if(!inLand(x,y))continue;
  if(SETTLEMENTS.some(s=>Math.hypot(s.x-x,(s.y-y)*1.2)<(s.hub?10:6.2)))continue;
  if(ROAD_SEGS.some(s=>distSeg(x,y,s[0],s[1])<2.2))continue;
  if(RIVER_SEGS.some(s=>distSeg(x,y,s[0],s[1])<3.4))continue;
  trees.push({x,y,h:9+r()*9,k:r()});
 }
 return{trees};
}

// клавиши смотрят на физическое положение (e.code), поэтому WASD работает и на русской раскладке (ЦФЫВ)
const MOVE={KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]};
const PAD=[['KeyW','▲','Вверх (W)'],['KeyA','◀','Влево (A)'],['KeyS','▼','Вниз (S)'],['KeyD','▶','Вправо (D)']];
let lastPos=null; // где стояла машина: при возврате из дела она остаётся на месте
const byId=id=>SETTLEMENTS.find(s=>s.id===id);
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;

export default function MapScreen({prog,saved,onStart,onResume,onMenu,onKm}){
 const homes=useMemo(()=>Object.fromEntries(SETTLEMENTS.map(s=>[s.id,houses(s)])),[]);
 const world=useMemo(buildWorld,[]);
 const box=useMemo(()=>{const ps=LAND.map(p=>P(p[0],p[1]));const xs=ps.map(p=>p[0]),ys=ps.map(p=>p[1]);return{x:Math.min(...xs)-30,y:Math.min(...ys)-100,w:Math.max(...xs)-Math.min(...xs)+60,h:Math.max(...ys)-Math.min(...ys)+135}},[]);
 const pos=useRef(lastPos||{x:SETTLEMENTS[0].x,y:SETTLEMENTS[0].y});
 const locRef=useRef(locate(pos.current.x,pos.current.y));
 const [loc,setLoc]=useState(locRef.current); // near — посёлок, в который въехали; nearest — ближайший
 const [sel,setSel]=useState(locRef.current.near||'sur'),[moving,setMoving]=useState(false),[trail,setTrail]=useState(null);
 const wrap=useRef(null),car=useRef(null),keys=useRef(new Set()),auto=useRef(null);
 const kmAcc=useRef(0),onKmRef=useRef(onKm),enterRef=useRef(()=>{});
 onKmRef.current=onKm;
 const done=prog.done,doneN=MAP_KEYS.filter(k=>done[k]).length,total=SETTLEMENTS.filter(s=>s.mission).length;
 const info=s=>{
  const c=s.mission&&MAP_CASES[s.mission];if(!c)return{st:s.hub?'hub':'quiet'};
  const d=done[s.mission];if(d)return{st:d.score>=60?'ok':'part',c,d};
  const stage=STORY_ORDER.indexOf(s.mission),previous=stage>0?STORY_ORDER[stage-1]:null;
  const unlocked=!previous||!!done[previous];
  return unlocked?{st:'threat',c,stage}:{st:'lock',c,need:1,stage};
 };
 const place=(x,y,axis)=>{const c=car.current;if(!c)return;const[a,b]=P(x,y);c.setAttribute('transform',`translate(${a.toFixed(1)} ${b.toFixed(1)})`);if(axis&&c.dataset.axis!==axis)c.dataset.axis=axis};

 // клавиши: WASD и стрелки едут, E (или Enter) заезжает в посёлок
 useEffect(()=>{
  const typing=e=>/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)||e.target?.isContentEditable;
  const down=e=>{
   if(e.ctrlKey||e.metaKey||e.altKey||typing(e))return;
   if(MOVE[e.code]){e.preventDefault();keys.current.add(e.code)}
   else if((e.code==='KeyE'||(e.code==='Enter'&&document.activeElement===document.body))&&!e.repeat)enterRef.current();
  };
  const up=e=>{keys.current.delete(e.code)},clear=()=>keys.current.clear();
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);
  return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear)};
 },[]);

 // игровой цикл: движение по клавишам, автопоездка по дороге, камера
 useEffect(()=>{
  let raf=0,last=performance.now(),flushAt=last;
  place(pos.current.x,pos.current.y,'x');
  const addKm=(km,now)=>{kmAcc.current+=km;if(now-flushAt>400&&kmAcc.current>=1){const n=Math.floor(kmAcc.current);kmAcc.current-=n;flushAt=now;onKmRef.current(n)}};
  const frame=now=>{
   const dt=Math.min(.05,(now-last)/1000);last=now;
   let sx=0,sy=0;for(const c of keys.current){const m=MOVE[c];if(m){sx+=m[0];sy+=m[1]}}
   let moved=false;
   if(sx||sy){ // ручное управление отменяет автопоездку
    if(auto.current){auto.current=null;setMoving(false);setTrail(null)}
    const r=driveStep(pos.current,[sx,sy],dt);
    if(r.d){pos.current={x:r.x,y:r.y};moved=true;place(r.x,r.y,Math.abs(r.dx)>=Math.abs(r.dy)?'x':'y');addKm(r.d*KM_PER_UNIT,now)}
   }else if(auto.current){
    const A=auto.current,t=Math.min(1,(now-A.t0)/A.dur),d=ease(t)*A.L;let i=1;while(i<A.seg.length-1&&A.seg[i]<d)i++;
    const f=(d-A.seg[i-1])/((A.seg[i]-A.seg[i-1])||1),p=A.pts[i-1],q=A.pts[i],x=p[0]+(q[0]-p[0])*f,y=p[1]+(q[1]-p[1])*f;
    pos.current={x,y};moved=true;place(x,y,Math.abs(q[0]-p[0])>=Math.abs(q[1]-p[1])?'x':'y');
    if(t>=1){onKmRef.current(A.km);auto.current=null;setMoving(false);setTrail(null)}
   }
   if(moved){
    lastPos=pos.current;
    const l=locate(pos.current.x,pos.current.y),o=locRef.current;
    if(l.near!==o.near||l.nearest!==o.nearest){locRef.current=l;setLoc(l);if(!auto.current&&l.near)setSel(l.near)}
    const w=wrap.current; // на узком экране камера держит машину по центру
    if(w&&car.current&&w.scrollWidth>w.clientWidth+2){const a=car.current.getBoundingClientRect(),b=w.getBoundingClientRect();w.scrollLeft+=((a.left+a.width/2)-(b.left+b.width/2))*.15}
   }
   raf=requestAnimationFrame(frame);
  };
  raf=requestAnimationFrame(frame);
  return()=>{cancelAnimationFrame(raf);const n=Math.floor(kmAcc.current);kmAcc.current=0;if(n)onKmRef.current(n)};
 },[]);

 useEffect(()=>{ // выбранный посёлок прокручивается в поле зрения на узком экране
  const w=wrap.current,el=w?.querySelector(`[data-id="${sel}"]`);if(!w||!el||w.scrollWidth<=w.clientWidth+2)return;
  const a=el.getBoundingClientRect(),b=w.getBoundingClientRect();
  w.scrollTo({left:w.scrollLeft+(a.left+a.width/2)-(b.left+b.width/2),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
 },[sel]);

 // автопоездка по дорогам к выбранному посёлку (клик по подписи или кнопка «Поехать»)
 function go(id){
  setSel(id);if(auto.current)return;
  const rt=findRoute(locRef.current.nearest,id);if(!rt)return;
  const pts=[[pos.current.x,pos.current.y],...rt.pts],seg=[0];
  for(let i=1;i<pts.length;i++)seg.push(seg[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  const L=seg[seg.length-1];if(L<.3)return;
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  auto.current={pts,seg,L,km:rt.km,t0:performance.now(),dur:reduce?1:Math.min(3200,700+L*55)};
  setMoving(true);setTrail(pts);
 }
 const press=(code,on)=>{on?keys.current.add(code):keys.current.delete(code)};

 const S=byId(sel),I=info(S),here=loc.near===sel&&!moving;
 const route=!here&&sel!==loc.near?findRoute(loc.nearest,sel):null;
 const resumeHere=I.c&&saved?.p?.key===I.c.key&&!saved.result;
 const N=loc.near?byId(loc.near):null,NI=N?info(N):null;
 const canEnter=!!(N&&NI.c&&NI.st!=='lock'&&!moving);
 enterRef.current=()=>{
  if(!canEnter)return;
  saved?.p?.key===NI.c.key&&!saved.result?onResume(saved):onStart({...NI.c});
 };
 const keyGo=(e,id)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go(id)}};
 const stIcon={threat:'!',ok:'✓',part:'✓',lock:''};

 // неподвижная часть карты не перерисовывается на каждом шаге машины
 const terrain=useMemo(()=><>
  <defs><clipPath id="landclip"><polygon points={poly(LAND.map(p=>P(p[0],p[1])))}/></clipPath></defs>
  <g className="slab">{LAND.map((p,i)=>{const q=LAND[(i+1)%LAND.length],a=P(p[0],p[1]),b=P(q[0],q[1]);return <polygon key={i} className="side" points={`${pt(a)} ${pt(b)} ${pt([b[0],b[1]+16])} ${pt([a[0],a[1]+16])}`}/>})}
   <polygon className="land" points={poly(LAND.map(p=>P(p[0],p[1])))}/></g>
  <g clipPath="url(#landclip)">
   <g className="grid">{Array.from({length:21},(_,i)=>i*5).map(v=><g key={v}><polyline points={poly([P(v,0),P(v,70)])}/>{v<=70&&<polyline points={poly([P(0,v),P(100,v)])}/>}</g>)}</g>
   <path className="river" d={smooth(RIVER)}/><path className="river2" d={smooth(RIVER)}/>
  </g>
  <g className="roads">{ROADS.map(([a,b,w,br],i)=>{const A=byId(a),B=byId(b);const d=smooth([[A.x,A.y],...w,[B.x,B.y]]);return <g key={i}><path className="road0" d={d}/><path className={'road'+(br?' bridge':'')} d={d}/></g>})}</g>
 </>,[]);
 const drawables=[...world.trees.map((t,i)=>({k:'t'+i,d:t.x+t.y,t})),...SETTLEMENTS.map(s=>({k:s.id,d:s.x+s.y,s}))].sort((a,b)=>a.d-b.d);
 const towns=useMemo(()=><g className="things">{drawables.map(o=>o.t?<g className="tree" key={o.k} transform={`translate(${pt(P(o.t.x,o.t.y))})`} style={{opacity:.7+o.t.k*.3}}><polygon className="tr1" points={`0,${-o.t.h-6} 5,-4 -5,-4`}/><polygon className="tr2" points={`0,${-o.t.h} 6.5,-1 -6.5,-1`}/></g>
  :(()=>{const s=o.s,i=info(s),on=sel===s.id;return <g key={s.id} className={'st st-'+i.st+(on?' on':'')+(s.hub?' hub':'')}>
   <polygon className="pad" points={poly([P(s.x-5,s.y-4),P(s.x+5,s.y-4),P(s.x+5,s.y+4),P(s.x-5,s.y+4)])}/>
   {homes[s.id].map((h,k)=><Box key={k} {...h}/>)}
   {s.kind&&<Landmark s={s}/>}
   {s.hub&&<g className="hq"><Box x={s.x-1.6} y={s.y-1.2} w={3.2} d={2.4} h={6} tone="blue"/></g>}
  </g>})()
 )}</g>,[done,sel]); // eslint-disable-line

 return <div className="mapscreen" data-screen="map">
  <header className="maphead">
   <button className="sm" onClick={onMenu}>← Меню</button>
   <div className="mt"><h1>Карта района</h1><p>Вы выездной специалист по защите. Ведите машину клавишами <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> (или стрелками) и заезжайте в посёлки с красными отметками: на месте начнётся расследование.</p></div>
   <div className="stats"><div className="stat"><span>Защищено</span><b>{Object.values(done).filter(d=>d.score>=60).length} из {total}</b></div><div className="stat"><span>В пути</span><b>{prog.km} км</b></div></div>
  </header>
  <div className="maplay">
   <div className="mapstage">
    <div className="mapwrap" ref={wrap} role="group" aria-label="Изометрическая карта Сургутского района">
     <svg className="iso" viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} role="img" aria-label="Карта: Администрация и посёлки района, дороги и река Обь">
      {terrain}
      {trail&&<path className="trail" d={smooth(trail)}/>}
      {towns}
      <g className="pins">{SETTLEMENTS.filter(s=>s.mission).map(s=>{const i=info(s),[x,y]=P(s.x,s.y,s.kind==='mast'?92:s.kind==='derrick'?86:s.kind==='boiler'?76:s.kind==='water'?72:s.kind==='hospital'?58:s.kind==='farm'?58:s.kind==='office'?56:54);
       return <g key={s.id} className={'pin pin-'+i.st} transform={`translate(${pt([x,y])})`}>{i.st==='threat'&&<circle className="pulse" r="11"/>}<line y1="9" y2="22"/><circle className="dot" r="11"/>
        {i.st==='lock'?<path className="lk" d="M-4,-1h8v6h-8zM-2.5,-1v-2.5a2.5,2.5 0 0 1 5,0v2.5"/>:<text y="4.5">{stIcon[i.st]}</text>}</g>})}</g>
      <g className="car" ref={car} data-axis="x" aria-hidden="true"><ellipse className="shadow" rx="15" ry="5" cy="3"/>
       <g className="cx"><Box x={-1.8} y={-.8} w={3.6} d={1.6} h={5} z={1} tone="amber"/><Box x={-.9} y={-.7} w={1.8} d={1.4} h={3.5} z={6} tone="glass"/></g>
       <g className="cy"><Box x={-.8} y={-1.8} w={1.6} d={3.6} h={5} z={1} tone="amber"/><Box x={-.7} y={-.9} w={1.4} d={1.8} h={3.5} z={6} tone="glass"/></g>
       <circle className="beacon" cy="-20" r="3.5"/></g>
      <g className="labels">{SETTLEMENTS.map(s=>{const[x,y]=P(s.x,s.y+(s.hub?7.6:s.kind?4.6:3.6));const on=sel===s.id;return <g key={s.id} data-id={s.id} className={'lab'+(on?' on':'')+(s.mission||s.hub?' major':'')} transform={`translate(${pt([x,y])})`} role="button" tabIndex="0" aria-label={s.name+', '+s.type+(s.pop?', около '+s.pop.toLocaleString('ru-RU')+' жителей':'')} onClick={()=>go(s.id)} onKeyDown={e=>keyGo(e,s.id)}>
       <rect className="hit" x="-62" y="-34" width="124" height="62"/><text className="nm" y="0">{s.name}</text>{s.pop&&<text className="pp" y="13">{s.type} · {s.pop>=1000?(s.pop/1000).toFixed(s.pop<10000?1:0).replace('.',',')+' тыс.':s.pop}</text>}{s.hub&&<text className="pp" y="13">штаб · {s.type.split(' ')[0]}</text>}</g>})}</g>
     </svg>
     <ul className="legend" aria-label="Обозначения"><li><i className="lg threat">!</i>Нужна помощь</li><li><i className="lg ok">✓</i>Защищено</li><li><i className="lg lock"/>Откроется позже</li><li className="lnote">Схема условная: посёлки и дороги расставлены приблизительно.</li></ul>
    </div>
    <div className="maphud">
     <p className="keys" aria-label="Управление"><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>ехать</span><span><kbd>E</kbd>войти</span><small>по дороге быстрее, чем по бездорожью</small></p>
     {N&&NI.c&&<div className={'enter'+(canEnter?'':' off')} role="status">
      {canEnter?<button className="pri" onClick={()=>enterRef.current()}><kbd>E</kbd>{NI.d?'Пройти заново':'Войти'}: {N.name}</button>:<span>{N.name}: дело закрыто по сюжету</span>}</div>}
     <div className="pad" aria-label="Управление касанием">{PAD.map(([c,ch,l])=><button key={c} type="button" className={'pb pb-'+c} aria-label={l}
      onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture?.(e.pointerId);press(c,true)}} onPointerUp={()=>press(c,false)} onPointerCancel={()=>press(c,false)} onLostPointerCapture={()=>press(c,false)}>{ch}</button>)}</div>
    </div>
   </div>
   <aside className="mpanel" aria-live="polite">
    <div key={sel} className="mcard">
     <span className="mk mono">{S.hub?'база':S.type}{S.pop?` · около ${S.pop.toLocaleString('ru-RU')} жителей`:''}</span>
     <h2>{S.name}</h2>
     {I.c?<>
      <p className="mo"><b>{I.c.company}</b>, {S.obj}.</p>
      <p className="storychapter">{MAP_STORY[S.mission]?.chapter} · {MAP_STORY[S.mission]?.arc}</p>
      <p>{I.c.brief}</p>
      <p className="storytext">{MAP_STORY[S.mission]?.story}</p>
      <p className="meta"><span className="tag">{I.c.level}</span>{I.st==='ok'&&<span className="good"> Защищено: {I.d.score} из 100</span>}{I.st==='part'&&<span> Пройдено: {I.d.score} из 100, можно лучше</span>}</p>
      {I.st==='lock'&&<p className="lockmsg">Закрыто по сюжету. Сначала завершите предыдущее расследование кампании.</p>}
      {moving&&!here?<p className="hint" role="status">Машина в пути… Любая клавиша движения возвращает управление вам.</p>:!here&&route&&<p className="hint">От вас до посёлка около {route.km} км, это примерно {Math.max(5,Math.round(route.km/KMH*60/5)*5)} мин. Можно ехать самому на WASD или нажать «Поехать».</p>}
      <div className="row">
       {!here&&<button className="pri" disabled={moving} onClick={()=>go(sel)}>Поехать</button>}
       {here&&I.st!=='lock'&&(resumeHere?<><button className="pri" onClick={()=>onResume(saved)}>Продолжить дело</button><button onClick={()=>onStart({...I.c})}>Начать заново</button></>:<button className="pri" onClick={()=>onStart({...I.c})}>{I.d?'Пройти заново':'Начать расследование'}</button>)}
      </div></>
     :S.hub?<><p>Здесь штаб. Отсюда вы выезжаете по дорогам района: на карте {total} посёлков, где нужна помощь, остальные пока спокойны.</p><p className="hint">Ведите машину на WASD к посёлку с красной отметкой или нажмите на его название: машина доедет сама.</p></>
      :<><p>Сводка тихая: подозрительных событий нет. Загляните в посёлки с отметками.</p>{!here&&<div className="row"><button disabled={moving} onClick={()=>go(sel)}>Проехать</button></div>}</>}
    </div>
    <h3 className="lh">Все дела · Нить Севера</h3>
    <p className="storyprogress">{doneN===MAP_KEYS.length?'Кампания завершена. Все узлы расследованы.':`Этап ${Math.min(doneN+1,STORY_ORDER.length)} из ${STORY_ORDER.length}. Новое дело откроется после завершения текущего.`}</p>
    <ul className="mlist">{STORY_ORDER.map(key=>{const s=SETTLEMENTS.find(x=>x.mission===key);if(!s)return null;const i=info(s),d=done[key];return <li key={s.id}><button className={sel===s.id?'on':''} onClick={()=>go(s.id)}><span className={'ml ml-'+i.st}>{d?'✓':i.st==='lock'?'·':'!'}</span><b>{s.name}</b><small>{MAP_STORY[key].chapter}</small></button></li>})}</ul>
   </aside>
  </div>
 </div>;
}
