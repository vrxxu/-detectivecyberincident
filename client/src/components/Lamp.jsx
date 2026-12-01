import {useEffect,useRef,useState} from 'react';
import Icon from './Icon.jsx';
import {paintWall} from '../wall.js';

const get=(k,d)=>{try{return localStorage.getItem(k)??d}catch{return d}};
const put=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const R=250,TAU=80; // радиус света (px) и инерция лампы (мс)

export default function Lamp(){
 const [on,setOn]=useState(()=>get('cq-lamp','1')==='1');
 const [theme,setTheme]=useState(()=>document.documentElement.dataset.theme||get('cq-theme','dark'));
 const cv=useRef(null),s=useRef({x:-1,y:-1,tx:-1,ty:-1,a:0,ta:0,raf:0,t:0,text:null,w:0,h:0,dpr:1,on:true,coarse:false,page:'menu'});
 useEffect(()=>{document.documentElement.dataset.theme=theme;put('cq-theme',theme);s.current.repaint?.()},[theme]);
 useEffect(()=>{document.documentElement.classList.toggle('lamp-on',on);put('cq-lamp',on?'1':'0');s.current.on=on;s.current.ta=on?1:0;s.current.kick?.()},[on]);
 useEffect(()=>{
  const c=cv.current,ctx=c.getContext('2d'),st=s.current,root=document.documentElement;
  const mq=matchMedia('(pointer:coarse)');st.coarse=mq.matches;
  function paintText(){
   const t=document.createElement('canvas');t.width=c.width;t.height=c.height;
   const g=t.getContext('2d');
   g.fillStyle=g.strokeStyle=getComputedStyle(root).getPropertyValue('--uvink').trim()||'#b9acff';
   paintWall(g,st.w,st.h,st.dpr,st.page);
   st.text=t;
  }
  function size(){
   st.dpr=Math.min(2,devicePixelRatio||1);st.w=innerWidth;st.h=innerHeight;
   c.width=Math.round(st.w*st.dpr);c.height=Math.round(st.h*st.dpr);paintText();draw();
  }
  function draw(){
   ctx.clearRect(0,0,c.width,c.height);
   if(!st.text||st.a<.01)return;
   const d=st.dpr,k=st.page==='menu'||st.page==='rvb'?1:.55; // в игровых вкладках свет мягче, чтобы читались таблицы
   if(st.coarse){ctx.globalAlpha=.1*st.a;ctx.drawImage(st.text,0,0);ctx.globalAlpha=1;return}
   if(st.x<-R)return;
   const x=st.x*d,y=st.y*d,r=R*d,x0=Math.max(0,x-r),y0=Math.max(0,y-r),w=Math.min(c.width,x+r)-x0,h=Math.min(c.height,y+r)-y0;
   if(w<=0||h<=0)return;
   ctx.save();ctx.globalAlpha=st.a*k;ctx.drawImage(st.text,x0,y0,w,h,x0,y0,w,h);
   // Защищённые зоны интерфейса: заголовок, навигация, карточки и панели.
   // Координаты берутся из DOM, поэтому маска подстраивается под размер экрана.
   ctx.globalAlpha=1;ctx.globalCompositeOperation='destination-out';
   // Защищаем только реальные области текста и интерактивные элементы.
   // Не маскируем целые карточки, сетки и абзацы по их полной ширине.
   const pad=2*d;
   const fillRect=(r,p=pad)=>{
    if(r&&r.width>0&&r.height>0)ctx.fillRect(r.left*d-p,r.top*d-p,r.width*d+2*p,r.height*d+2*p);
   };
   document.querySelectorAll('.top,.rail,.dock,.onair,main button,main a,main input,main textarea,main select,main label,[role="button"],.menu button,.menu a').forEach(el=>{
    fillRect(el.getBoundingClientRect(),2*d);
   });
   const textNodes=document.querySelectorAll([
    'main h1','main h2','main h3','main h4','main p','main li','main th','main td',
    'main .tag','main .hint','main .mut','main .stat','main .eyebrow','main .toast',
    '.menu h1','.menu h2','.menu h3','.menu h4','.menu p','.menu .lead',
    '.rvb-page .caseno','.rvb-page h1','.rvb-page h2','.rvb-page h3',
    '.rvb-page p','.rvb-page li','.rvb-page th','.rvb-page td',
    '.rvb-page .hint','.rvb-page .tag'
   ].join(','));
   textNodes.forEach(el=>{
    const range=document.createRange();
    range.selectNodeContents(el);
    Array.from(range.getClientRects()).forEach(r=>fillRect(r,1.5*d));
   });
   ctx.globalCompositeOperation='destination-in';
   const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.5,'rgba(0,0,0,.92)');g.addColorStop(.8,'rgba(0,0,0,.4)');g.addColorStop(1,'rgba(0,0,0,0)');
   ctx.fillStyle=g;ctx.fillRect(x0,y0,w,h);ctx.restore();
  }
  // свет догоняет курсор с инерцией, поэтому движется плавно, а не прыгает
  function tick(now){
   st.raf=0;const dt=Math.min(64,now-(st.t||now));st.t=now;const k=1-Math.exp(-dt/TAU);
   st.x+=(st.tx-st.x)*k;st.y+=(st.ty-st.y)*k;st.a+=(st.ta-st.a)*(1-Math.exp(-dt/180));
   root.style.setProperty('--mx',st.x.toFixed(1)+'px');root.style.setProperty('--my',st.y.toFixed(1)+'px');
   draw();
   if(Math.abs(st.tx-st.x)>.3||Math.abs(st.ty-st.y)>.3||Math.abs(st.ta-st.a)>.01)st.raf=requestAnimationFrame(tick);else st.t=0;
  }
  st.kick=()=>{if(!st.raf)st.raf=requestAnimationFrame(tick)};
  st.repaint=()=>{if(st.w){paintText();draw()}};
  // вкладка сменилась: у каждой свой рисунок стены
  const detect=()=>{const el=document.querySelector('[data-screen]');const p=el?.dataset.screen||'menu';if(p!==st.page){st.page=p;st.repaint()}};
  const mo=new MutationObserver(detect);mo.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-screen']});
  const move=e=>{if(e.pointerType==='touch')return;if(st.x<-R){st.x=e.clientX;st.y=e.clientY}st.tx=e.clientX;st.ty=e.clientY;st.ta=st.on?1:0;st.kick()};
  const leave=()=>{st.ta=0;st.kick()};
  const enter=()=>{st.ta=st.on?1:0;st.kick()};
  detect();size();
  let rt=0;const onResize=()=>{clearTimeout(rt);rt=setTimeout(size,120)};
  addEventListener('pointermove',move,{passive:true});root.addEventListener('pointerleave',leave);root.addEventListener('pointerenter',enter);addEventListener('resize',onResize);
  document.fonts?.ready.then(()=>{paintText();draw()}).catch(()=>{});
  if(st.coarse){st.ta=1;st.kick()}
  return()=>{mo.disconnect();removeEventListener('pointermove',move);root.removeEventListener('pointerleave',leave);root.removeEventListener('pointerenter',enter);removeEventListener('resize',onResize);cancelAnimationFrame(st.raf);clearTimeout(rt)};
 },[]);
 const dark=theme==='dark';
 return <>
  <canvas ref={cv} className="wall" aria-hidden="true"/>
  <div className="dock" role="group" aria-label="Оформление">
   <button className="sm lampbtn" aria-pressed={on} onClick={()=>setOn(!on)} title="Курсор-лампа проявляет скрытые записи"><Icon n="lamp"/><span className="t">УФ-лампа</span></button>
   <button className="sm" onClick={()=>setTheme(dark?'light':'dark')} title={dark?'Светлая тема':'Тёмная тема'}><Icon n={dark?'sun':'moon'}/><span className="t">{dark?'День':'Ночь'}</span></button>
  </div>
 </>;
}
