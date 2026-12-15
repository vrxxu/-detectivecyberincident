import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {SETTLEMENTS,MAP_CASES,MAP_KEYS,STORY_ORDER,MAP_STORY,KMH,KM_PER_UNIT,findRoute,locate} from '../../../shared/map.js';
import Map3D from './Map3D.jsx';

const DRIVE={KeyW:'go',ArrowUp:'go',KeyS:'back',ArrowDown:'back',KeyA:'right',ArrowLeft:'left',KeyD:'left',ArrowRight:'right'};
let lastPos=null;
const byId=id=>SETTLEMENTS.find(s=>s.id===id);
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;

export default function MapScreen({prog,saved,onStart,onResume,onMenu,onKm}){
 const pos=useRef(lastPos||{x:SETTLEMENTS[0].x,y:SETTLEMENTS[0].y});
 const locRef=useRef(locate(pos.current.x,pos.current.y));
 const [loc,setLoc]=useState(locRef.current);
 const nextKey=STORY_ORDER.find(key=>!prog.done[key]);
 const nextCase=SETTLEMENTS.find(s=>s.mission===nextKey);
 const [sel,setSel]=useState(nextCase?.id||locRef.current.near||'sur');
 const [moving,setMoving]=useState(false),[trail,setTrail]=useState(null),[goalNear,setGoalNear]=useState(null),[showControls,setShowControls]=useState(true),[hintKey,setHintKey]=useState(0),[hudOpen,setHudOpen]=useState(false),[hudVisible,setHudVisible]=useState(true);
 const [trainingStep,setTrainingStep]=useState(-1),[trainingSpot,setTrainingSpot]=useState(null),[trainingCardStyle,setTrainingCardStyle]=useState({});
 const trainingActive=useRef(false);
 const car=useRef(null),keys=useRef(new Set()),auto=useRef(null),heading=useRef(-.62),selectedRef=useRef(sel),goalNearRef=useRef(null);
 selectedRef.current=sel;
 const kmAcc=useRef(0),onKmRef=useRef(onKm),enterRef=useRef(()=>{});
 onKmRef.current=onKm;
 const done=prog.done,doneN=MAP_KEYS.filter(k=>done[k]).length,total=SETTLEMENTS.filter(s=>s.mission).length;
 useEffect(()=>{const key=STORY_ORDER.find(k=>!done[k]);const next=SETTLEMENTS.find(s=>s.mission===key);if(next)setSel(next.id);},[done]);
 useEffect(()=>{setShowControls(true);const timer=setTimeout(()=>setShowControls(false),10000);return()=>clearTimeout(timer);},[hintKey]);
 useEffect(()=>{trainingActive.current=trainingStep>=0;},[trainingStep]);
 // Первое посещение карты запускает короткий интерактивный инструктаж.
 useEffect(()=>{try{if(localStorage.getItem('cq-map-training-v3')!=='done'){setHudVisible(true);setHudOpen(true);setTrainingStep(0);}}catch{}},[]);
 const finishTraining=()=>{setTrainingStep(-1);setTrainingSpot(null);try{localStorage.setItem('cq-map-training-v3','done')}catch{}};
<<<<<<< HEAD
 const trainingNext=()=>trainingStep>=trainingCopy.length-1?finishTraining():setTrainingStep(v=>v+1);
=======
 const trainingNext=()=>trainingStep>=4?finishTraining():setTrainingStep(v=>v+1);
>>>>>>> 318b7c16acf6baf99ca72f48ea7f5a802fc0d3d2
 const trainingTargets=['.maphud .driving-keys','.game-hud-launch','.game-map-hud .mcard','.game-map-hud .mlist li button.on','.game-map-hud .mcard .row button'];
 useEffect(()=>{
  if(trainingStep<0){setTrainingSpot(null);return;}
  if(trainingStep>=2){setHudVisible(true);setHudOpen(true);}
  const selector=trainingTargets[trainingStep];let raf=0,tries=0;
  const measure=()=>{const el=document.querySelector(selector);if(!el&&tries++<30){raf=requestAnimationFrame(measure);return;}
   const target=el||document.querySelector('.maphud .driving-keys');if(!target)return;
   if(trainingStep>=3)target.scrollIntoView?.({block:'nearest',inline:'nearest'});
   const r=target.getBoundingClientRect();
   setTrainingSpot({left:Math.max(3,r.left-6),top:Math.max(3,r.top-6),width:Math.min(innerWidth-6,r.width+12),height:Math.min(innerHeight-6,r.height+12)});
   const placeAbove=r.top>innerHeight*.52;
   setTrainingCardStyle(placeAbove?{top:'14px',bottom:'auto'}:{top:'auto',bottom:'14px'});
  };
  raf=requestAnimationFrame(measure);window.addEventListener('resize',measure);window.addEventListener('scroll',measure,true);
  return()=>{cancelAnimationFrame(raf);window.removeEventListener('resize',measure);window.removeEventListener('scroll',measure,true);};
 },[trainingStep,hudOpen]);
 const trainingCopy=[
  ['Управление автомобилем','Используйте W — газ, S — тормоз и движение назад, A и D — поворот. E — войти в объект. Управление доступно с клавиатуры.'],
  ['Панель досье','Нажмите на эту плашку, чтобы раскрыть досье кампании. Внутри находятся сведения о выбранном населённом пункте и ходе расследования.'],
  ['Карточка объекта','В карточке прочитайте описание инцидента, компанию и сюжетную подсказку перед поездкой.'],
  ['Список дел','Здесь отображаются этапы кампании. Выделенное дело доступно сейчас; закрытые откроются после предыдущих этапов.'],
  ['Действие по выбранному делу','Нажмите эту кнопку, чтобы отправиться к объекту. Когда подъедете к нему, появится возможность войти и начать расследование.']
];
 const info=s=>{
  const c=s.mission&&MAP_CASES[s.mission];if(!c)return{st:s.hub?'hub':'quiet'};
  const d=done[s.mission];if(d)return{st:d.score>=60?'ok':'part',c,d};
  const stage=STORY_ORDER.indexOf(s.mission),previous=stage>0?STORY_ORDER[stage-1]:null;
  return !previous||done[previous]?{st:'threat',c,stage}:{st:'lock',c,need:1,stage};
 };
 const place=(x,y,direction)=>{const actual=car.current?.setPosition(x,y,typeof direction==='number'?direction:heading.current);if(actual){pos.current={x:actual.x,y:actual.y};heading.current=actual.heading;lastPos=pos.current;}return actual;};

 // W/S — газ и задний ход, A — вправо, D — влево, E — войти в объект
 useEffect(()=>{
  const typing=e=>/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)||e.target?.isContentEditable;
  const down=e=>{
   if(trainingActive.current||e.ctrlKey||e.metaKey||e.altKey||typing(e))return;
   if(DRIVE[e.code]){e.preventDefault();keys.current.add(e.code);}
   else if((e.code==='KeyE'||(e.code==='Enter'&&document.activeElement===document.body))&&!e.repeat)enterRef.current();
  };
  const up=e=>keys.current.delete(e.code),clear=()=>keys.current.clear();
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);
  return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);};
 },[]);

 // Vehicle physics and route-following. Map3D only renders the world and follows this position.
 useEffect(()=>{
  let raf=0,last=performance.now(),flushAt=last,physicsAcc=0;
  place(pos.current.x,pos.current.y,heading.current);
  const addKm=(km,now)=>{kmAcc.current+=km;if(now-flushAt>400&&kmAcc.current>=1){const n=Math.floor(kmAcc.current);kmAcc.current-=n;flushAt=now;onKmRef.current(n);}};
  const frame=now=>{
   const dt=Math.min(.05,(now-last)/1000);last=now;
   let throttle=0,steer=0;
   for(const c of keys.current){const action=DRIVE[c];if(action==='go')throttle=1;else if(action==='back')throttle=-1;else if(action==='left')steer=-1;else if(action==='right')steer=1;}
   let moved=false;
   if((throttle||steer)&&auto.current){auto.current=null;setMoving(false);setTrail(null);}
   if(auto.current){
    const A=auto.current,t=Math.min(1,(now-A.t0)/A.dur),d=ease(t)*A.L;let i=1;
    while(i<A.seg.length-1&&A.seg[i]<d)i++;
    const f=(d-A.seg[i-1])/((A.seg[i]-A.seg[i-1])||1),p=A.pts[i-1],q=A.pts[i];
    const x=p[0]+(q[0]-p[0])*f,y=p[1]+(q[1]-p[1])*f;
    pos.current={x,y};moved=true;heading.current=Math.atan2(q[0]-p[0],-(q[1]-p[1]));place(x,y,heading.current);
    if(t>=1){onKmRef.current(A.km);auto.current=null;setMoving(false);setTrail(null);}
   }else if(throttle||steer||(car.current?.speed?.()||0)>.08){
    physicsAcc=Math.min(.1,physicsAcc+dt);
    const fixed=1/60;let result=null;
    while(physicsAcc>=fixed){
     result=car.current?.drive({up:throttle>0,down:throttle<0,left:steer<0,right:steer>0},fixed)||result;
     physicsAcc-=fixed;
    }
    if(result){
     const nx=result.x,ny=result.y,actual=Math.hypot(nx-pos.current.x,ny-pos.current.y);
     heading.current=result.heading;
     if(actual>.00001){pos.current={x:nx,y:ny};moved=true;addKm(actual*KM_PER_UNIT,now);}
    }
   }else{physicsAcc=0;}
   if(moved){
    lastPos=pos.current;
    const l=locate(pos.current.x,pos.current.y),old=locRef.current;
    if(l.near!==old.near||l.nearest!==old.nearest){locRef.current=l;setLoc(l);if(!auto.current&&l.near)setSel(l.near);}
   }
   const atPoint=car.current?.nearGoal(selectedRef.current)?selectedRef.current:null;
   if(atPoint!==goalNearRef.current){goalNearRef.current=atPoint;setGoalNear(atPoint);}
   raf=requestAnimationFrame(frame);
  };
  raf=requestAnimationFrame(frame);
  return()=>{cancelAnimationFrame(raf);const n=Math.floor(kmAcc.current);kmAcc.current=0;if(n)onKmRef.current(n);};
 },[]);

 function go(id){
  setSel(id);if(auto.current)return;
  const rt=findRoute(locRef.current.nearest,id);if(!rt)return;
  const pts=[[pos.current.x,pos.current.y],...rt.pts];
  const goal=car.current?.goalPosition(id);
  if(goal)pts.push([goal.x,goal.y]);
  const end=car.current?.nearestFreePosition(pts[pts.length-1][0],pts[pts.length-1][1]);
  if(end)pts[pts.length-1]=[end.x,end.y];
  const seg=[0];
  for(let i=1;i<pts.length;i++)seg.push(seg[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  const L=seg[seg.length-1];if(L<.3)return;
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  auto.current={pts,seg,L,km:rt.km,t0:performance.now(),dur:reduce?1:Math.min(14000,1500+L*165)};
  setMoving(true);setTrail(pts);
 }
 const press=(code,on)=>{if(on)keys.current.add(code);else keys.current.delete(code);};
 const S=byId(sel),I=info(S),here=goalNear===sel&&!moving,townHere=loc.near===sel&&!moving;
 const route=!here&&!townHere&&sel!==loc.near?findRoute(loc.nearest,sel):null;
 const resumeHere=I.c&&saved?.p?.key===I.c.key&&!saved.result;
 const N=byId(goalNear||loc.near),NI=N?info(N):null;
 const canEnter=!!(N&&NI.c&&NI.st!=='lock'&&!moving&&goalNear===N.id);
 enterRef.current=()=>{
  if(!canEnter)return;
  saved?.p?.key===NI.c.key&&!saved.result?onResume(saved):onStart({...NI.c});
 };
 const statuses=Object.fromEntries(SETTLEMENTS.map(s=>[s.id,info(s).st]));

 return <div className="mapscreen game-map-screen" data-screen="map">
  <div className="maplay">
   <div className="mapstage">
    <header className="maphead game-map-head">
     <button className="sm" onClick={onMenu}>← Меню</button>
     <button className="training-launch" onClick={()=>{setHudVisible(true);setHudOpen(false);setTrainingStep(0);}}>ОБУЧЕНИЕ</button>
     <div className="mt"><h1>Карта района</h1><p>Выезжайте по шоссе, добирайтесь до отмеченной точки у объекта и начинайте расследование.</p></div>
     <div className="stats"><div className="stat"><span>Защищено</span><b>{Object.values(done).filter(d=>d.score>=60).length} из {total}</b></div><div className="stat"><span>В пути</span><b>{prog.km} км</b></div></div>
    </header>
    <div className="mapwrap" role="group" aria-label="Трёхмерная карта Сургутского района">
     <Map3D ref={car} initialPosition={pos.current} initialHeading={heading.current} selected={sel} statuses={statuses} trail={trail} onSelect={go}/>
     <ul className="legend" aria-label="Обозначения"><li><i className="lg threat">!</i>Нужно расследовать</li><li><i className="lg ok">✓</i>Защищено</li><li><i className="lg lock"/>Откроется позже</li><li className="lnote">Клик по метке — проложить маршрут. Камера автоматически держит удобный ракурс за машиной.</li></ul>
    </div>
    <div className="maphud">
     <div className="keys driving-keys" aria-label="Управление автомобилем">
      <b>УПРАВЛЕНИЕ</b>
      <span><kbd>W</kbd> газ <kbd>S</kbd> тормоз / назад</span>
      <span><kbd>A</kbd><kbd>D</kbd> поворот</span>
      <span><kbd>E</kbd> войти в объект</span>
     </div>
     {N&&NI.c&&<div className={'enter'+(canEnter?'':' off')} role="status">{canEnter?<button className="pri" onClick={()=>enterRef.current()}><kbd>E</kbd>{NI.d?'Пройти заново':'Войти'}: {N.name}</button>:NI.st==='lock'?<span>{N.name}: дело закрыто по сюжету</span>:<span>Подъедьте к отмеченной точке у объекта, чтобы войти в задание.</span>}</div>}
    </div>
   {hudVisible&&<div className={'game-hud-dock'+(hudOpen?' is-open':'')}>
    {!hudOpen?<button className="game-hud-launch" onClick={()=>setHudOpen(true)} aria-expanded="false"><span className="hud-led"/><span><b>ДОСЬЕ / КАМПАНИЯ</b><small>{S.name} · этап {Math.min(doneN+1,STORY_ORDER.length)} из {STORY_ORDER.length}</small></span><i>⌃</i></button>:<button className="game-hud-collapse" onClick={()=>setHudOpen(false)} aria-expanded="true">СВЕРНУТЬ HUD <span>⌄</span></button>}
    {hudOpen&&<aside className="mpanel game-map-hud" aria-live="polite">
    <div key={sel} className="mcard">
     <span className="mk mono">{S.hub?'база':S.type}{S.pop?` · около ${S.pop.toLocaleString('ru-RU')} жителей`:''}</span>
     <h2>{S.name}</h2>
     {I.c?<>
      <p className="mo"><b>{I.c.company}</b>, {S.obj}.</p>
      <p className="storychapter">{MAP_STORY[S.mission]?.chapter} · {MAP_STORY[S.mission]?.arc}</p>
      <p>{I.c.brief}</p><p className="storytext">{MAP_STORY[S.mission]?.story}</p>
      <p className="meta"><span className="tag">{I.c.level}</span>{I.st==='ok'&&<span className="good"> Защищено: {I.d.score} из 100</span>}{I.st==='part'&&<span> Пройдено: {I.d.score} из 100, можно лучше</span>}</p>
      {I.st==='lock'&&<p className="lockmsg">Закрыто по сюжету. Сначала завершите предыдущее расследование кампании.</p>}
      {moving&&!here?<p className="hint" role="status">Машина в пути… Любая клавиша управления возвращает руль вам.</p>:townHere&&!here?<p className="hint">Вы в городе. Подъедьте к отмеченной точке у здания, чтобы открыть задание.</p>:!here&&route&&<p className="hint">От вас до посёлка около {route.km} км, это примерно {Math.max(5,Math.round(route.km/KMH*60/5)*5)} мин. Ведите сами или включите автопилот.</p>}
      <div className="row">{!here&&!townHere&&<button className="pri" disabled={moving} onClick={()=>go(sel)}>Поехать</button>}{here&&I.st!=='lock'&&(resumeHere?<><button className="pri" onClick={()=>onResume(saved)}>Продолжить дело</button><button onClick={()=>onStart({...I.c})}>Начать заново</button></>:<button className="pri" onClick={()=>onStart({...I.c})}>{I.d?'Пройти заново':'Начать расследование'}</button>)}</div>
     </>:S.hub?<><p>Здесь штаб. Отсюда вы выезжаете по дорогам района: на карте {total} посёлков, где нужна помощь, остальные пока спокойны.</p><p className="hint">Камера автоматически следует за машиной. Выберите нужный населённый пункт и доберитесь до отмеченной точки у объекта.</p></>:<><p>Сводка тихая: подозрительных событий нет. Загляните в посёлки с отметками.</p>{!here&&<div className="row"><button disabled={moving} onClick={()=>go(sel)}>Проехать</button></div>}</>}
    </div>
    <h3 className="lh">Все дела · Нить Севера</h3>
    <p className="storyprogress">{doneN===MAP_KEYS.length?'Кампания завершена. Все узлы расследованы.':`Этап ${Math.min(doneN+1,STORY_ORDER.length)} из ${STORY_ORDER.length}. Новое дело откроется после завершения текущего.`}</p>
    <ul className="mlist">{STORY_ORDER.map(key=>{const s=SETTLEMENTS.find(x=>x.mission===key);if(!s)return null;const i=info(s),d=done[key];return <li key={s.id}><button className={sel===s.id?'on':''} onClick={()=>go(s.id)}><span className={'ml ml-'+i.st}>{d?'✓':i.st==='lock'?'·':'!'}</span><b>{s.name}</b><small>{MAP_STORY[key].chapter}</small></button></li>;})}</ul>
    </aside>}
   </div>}
   {!hudVisible&&<button className="game-hud-reopen" onClick={()=>setHudVisible(true)} title="Показать HUD">HUD +</button>}
   {hudVisible&&<button className="game-hud-hide" onClick={()=>{setHudVisible(false);setHudOpen(false);}} title="Скрыть HUD">×</button>}
   </div>
  </div>
  {trainingStep>=0&&createPortal(<div className="map-training map-training-spotlight" role="dialog" aria-modal="true" aria-label="Обучение сотрудника">
   {trainingSpot&&<div className="training-spotlight" style={trainingSpot}/>}
   <section className="training-card training-card-safe" style={trainingCardStyle}>
<<<<<<< HEAD
    <div className="training-kicker">FORENSIX · ВВОДНЫЙ ИНСТРУКТАЖ · {trainingStep+1}/{trainingCopy.length}</div>
    <h2>{trainingCopy[trainingStep][0]}</h2>
    <p>{trainingCopy[trainingStep][1]}</p>
    <div className="training-progress">{trainingCopy.map((_,i)=><i key={i} className={i<=trainingStep?'active':''}/>)}</div>
    <div className="training-actions"><button className="training-skip" onClick={finishTraining}>Пропустить</button><button className="training-next" onClick={trainingNext}>{trainingStep===trainingCopy.length-1?'Завершить':'Далее →'}</button></div>
=======
    <div className="training-kicker">FORENSIX · ВВОДНЫЙ ИНСТРУКТАЖ · {trainingStep+1}/5</div>
    <h2>{trainingCopy[trainingStep][0]}</h2>
    <p>{trainingCopy[trainingStep][1]}</p>
    <div className="training-progress">{trainingCopy.map((_,i)=><i key={i} className={i<=trainingStep?'active':''}/>)}</div>
    <div className="training-actions"><button className="training-skip" onClick={finishTraining}>Пропустить</button><button className="training-next" onClick={trainingNext}>{trainingStep===4?'Завершить':'Далее →'}</button></div>
>>>>>>> 318b7c16acf6baf99ca72f48ea7f5a802fc0d3d2
   </section>
  </div>,document.body)}
 </div>;
}
