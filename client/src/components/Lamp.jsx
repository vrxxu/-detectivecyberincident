import {useEffect,useRef,useState} from 'react';
import Icon from './Icon.jsx';

const get=(k,d)=>{try{return localStorage.getItem(k)??d}catch{return d}};
const put=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const GLYPHS='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZアイウエオカキクケコサシスセソタチツテト';

// Постоянный фоновый Matrix rain с независимым переключателем.
export default function Lamp({screen='menu'}){
 const [on,setOn]=useState(true);
 // Матрица всегда отключена только на игровой карте; на остальных экранах включается автоматически.
 const visibleOn=screen!=='map'&&on;
 useEffect(()=>{if(screen!=='map')setOn(true)},[screen]);
 const cv=useRef(null);
 useEffect(()=>{
  const canvas=cv.current,ctx=canvas.getContext('2d');
  let w=0,h=0,dpr=1,raf=0,last=0,drops=[];
  const fontSize=15;
  function resize(){
   dpr=Math.min(1.6,window.devicePixelRatio||1);w=window.innerWidth;h=window.innerHeight;
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
   canvas.style.width=w+'px';canvas.style.height=h+'px';
   const cols=Math.ceil(w/fontSize);
   drops=Array.from({length:cols},()=>({y:Math.random()*-h/fontSize,speed:.09+Math.random()*.19,len:8+Math.floor(Math.random()*17)}));
  }
  function frame(now){
   raf=0;if(!visibleOn)return;
   const dt=Math.min(48,now-(last||now));last=now;
   ctx.clearRect(0,0,canvas.width,canvas.height);
   ctx.save();ctx.scale(dpr,dpr);
   ctx.font=`${fontSize}px "JetBrains Mono",ui-monospace,monospace`;ctx.textBaseline='top';
   for(let i=0;i<drops.length;i++){
    const p=drops[i];p.y+=p.speed*dt/16.67;
    if(p.y-p.len>h/fontSize){p.y=-Math.random()*35;p.speed=.09+Math.random()*.19;p.len=8+Math.floor(Math.random()*17)}
    for(let n=0;n<p.len;n++){
     const yy=(p.y-n)*fontSize;if(yy<0||yy>h)continue;
     const ch=GLYPHS[(Math.random()*GLYPHS.length)|0];
     ctx.globalAlpha=(n===0?.52:.045+(1-n/p.len)*.14);
     ctx.fillStyle=n===0?'#caffd8':'#45d879';ctx.fillText(ch,i*fontSize,yy);
    }
   }
   ctx.restore();
   raf=requestAnimationFrame(frame);
  }
  const start=()=>{if(visibleOn&&!raf){last=0;raf=requestAnimationFrame(frame)}};
  const stop=()=>{if(raf)cancelAnimationFrame(raf);raf=0;ctx.clearRect(0,0,canvas.width,canvas.height)};
  resize();if(visibleOn)start();
  window.addEventListener('resize',resize);
  const visibility=()=>document.hidden?stop():start();
  document.addEventListener('visibilitychange',visibility);
  return()=>{stop();window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',visibility)};
 },[visibleOn]);
 useEffect(()=>{put('cq-matrix',visibleOn?'1':'0');document.documentElement.classList.toggle('matrix-off',!visibleOn)},[visibleOn]);
 return <>
  <canvas ref={cv} className="wall matrix-wall" aria-hidden="true"/>
  <div className="dock matrix-dock" role="group" aria-label="Эффекты экрана">
   <button className="sm matrix-toggle" aria-pressed={visibleOn} onClick={()=>setOn(v=>!v)} title={screen==='map'?'Матричный фон автоматически выключен на карте':'Включить или выключить матричный фон'}>
    <Icon n="terminal"/><span className="t">MATRIX {visibleOn?'ON':'OFF'}</span>
   </button>
  </div>
 </>;
}
