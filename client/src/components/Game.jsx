import React,{useEffect,useMemo,useRef,useState} from 'react';
import {DECISIONS,buildScenario} from '../../../shared/scenario.js';
import {clk,core,damage,has} from '../../../shared/game.js';
import caseNo from '../caseNo.js';
import {Story,Mail,Logs,Board} from './Evidence.jsx';
import Terminal from './Terminal.jsx';
import Browser from './Browser.jsx';
import {Verdict,Report} from './Verdict.jsx';
import Mascot from './Mascot.jsx';
import Overlay from './Overlay.jsx';
import Icon from './Icon.jsx';

// [ключ, название, пояснение, экран, группа, значок]
const TABS=[
 ['story','Сюжет','Задача и хроника',Story,'Дело','story'],
 ['mail','Почта','Письма сотрудников',Mail,'Искать следы','mail'],
 ['logs','Логи','Здесь отмечают улики',Logs,'Искать следы','logs'],
 ['term','Терминал','Команды на узле',Terminal,'Искать следы','term'],
 ['web','Браузер','Проверка доменов и IP',Browser,'Искать следы','web'],
 ['board','Улики','Что уже найдено',Board,'Итог','board'],
 ['verdict','Вердикт','Закрыть дело',Verdict,'Итог','verdict']];
const REPORT=['report','Отчёт','Разбор дела',Report,'Итог','report'];

// подсказка новичку: что сделать прямо сейчас
function nextStep(C,S){
 if(S.result)return null;
 const list=core(C),n=list.filter(k=>has(S,k)).length;
 if(!Object.keys(S.found).length)return {text:C.p.vector==='phish'?'Откройте «Почту» или «Логи» и найдите, как атакующий попал внутрь. Подозрительную строку отметьте кнопкой «В улики».':'Откройте «Логи» и найдите первую подозрительную строку. Отметьте её кнопкой «В улики».',to:'logs',cta:'Открыть логи'};
 if(n<list.length)return {text:`Найдено ключевых улик: ${n} из ${list.length}. Ищите дальше в логах, терминале и браузере.`,to:'logs',cta:'К логам'};
 return {text:'Все ключевые улики собраны. Можно выносить вердикт.',to:'verdict',cta:'К вердикту'};
}

// личные записи игрока: хранятся на устройстве отдельно для каждого дела
export function Notebook({C,S,onClose}){
 const key='cq-notes:'+(S.p.key||'x');
 const [v,setV]=useState(()=>{try{return localStorage.getItem(key)||''}catch{return ''}});
 const [inserted,setInserted]=useState(()=>{try{return JSON.parse(localStorage.getItem(key+':inserted')||'[]')}catch{return []}});
 const ref=useRef(null);
 useEffect(()=>{try{localStorage.setItem(key,v)}catch{}},[key,v]);
 useEffect(()=>{try{localStorage.setItem(key+':inserted',JSON.stringify(inserted))}catch{}},[key,inserted]);
 useEffect(()=>{if(matchMedia('(pointer:fine)').matches)ref.current?.focus({preventScroll:true})},[]);
 const addFound=()=>{
  const fresh=Object.keys(S.found).filter(k=>!inserted.includes(k));
  if(!fresh.length)return;
  const t=fresh.map(k=>'• '+C.ev[k].title).join('\n');
  setV(x=>(x?x.replace(/\s*$/,'\n\n'):'')+'Найдено:\n'+t+'\n');
  setInserted(x=>[...x,...fresh]);
 };
 const clearNotes=()=>{setV('');setInserted([])};
 const freshCount=Object.keys(S.found).filter(k=>!inserted.includes(k)).length;
 return <aside className="nb" aria-label="Блокнот детектива" onKeyDown={e=>{if(e.key==='Escape')onClose()}}>
  <div className="nbh"><h2>Блокнот детектива</h2><button className="sm" onClick={onClose}>Закрыть</button></div>
  <textarea ref={ref} value={v} onChange={e=>setV(e.target.value)} aria-label="Ваши записи по делу" placeholder="Пишите сюда версии, адреса, время. Например: «03:12 — первый запуск, кто вошёл?»"/>
  <div className="nbf"><button className="sm" onClick={addFound} disabled={!freshCount}>{freshCount?`Вставить новые улики (${freshCount})`:"Все найденные улики уже добавлены"}</button><button className="sm" onClick={clearNotes}>Очистить</button><span className="hint">Каждая улика добавляется автоматически не более одного раза. Записи хранятся на этом устройстве.</span></div>
 </aside>;
}

export default function Game({S,dispatch,ai,back='Меню',onMenu,onRestart,onMap}){
 const C=useMemo(()=>buildScenario(S.p),[S.p]);
 const [tab,setTab]=useState('story');
 // состояние вкладок живёт здесь, чтобы переживать переключения
 const [ui,setUi]=useState({src:'gate',log:'',mail:0,url:'search.example'});
 const [byte,setByte]=useState(false);
 const [nb,setNb]=useState(false);
 const [caseTrainingStep,setCaseTrainingStep]=useState(-1),[caseTrainingSpot,setCaseTrainingSpot]=useState(null);
 const tabs=S.result?[...TABS.slice(0,6),REPORT]:TABS;
 const current=S.result&&tab==='verdict'?'report':tab;
 const View=(tabs.find(t=>t[0]===current)||tabs[0])[3];
 const go=t=>{setTab(t);dispatch({type:'clearFlash'});if(window.innerWidth<900)setByte(false);if(window.scrollY>0)window.scrollTo(0,0)};
 const send=a=>{if(a.type==='hint')setByte(true);if(a.type==='submit')window.scrollTo(0,0);dispatch(a)};
 const d=damage(S),list=core(C),n=list.filter(k=>has(S,k)).length,step=nextStep(C,S);
 const count={mail:null,board:Object.keys(S.found).length||null};
 const topRef=useRef(null),appRef=useRef(null),[hide,setHide]=useState(false);
 // высота шапки нужна боковой панели, чтобы она не заезжала под шапку
 useEffect(()=>{const t=topRef.current,a=appRef.current;if(!t||!a)return;const set=()=>a.style.setProperty('--top-h',t.offsetHeight+'px');set();const ro=new ResizeObserver(set);ro.observe(t);return()=>ro.disconnect()},[]);
 // уведомление висит поверх страницы и само исчезает, поэтому не двигает содержимое
 useEffect(()=>{setHide(false);if(!S.flash)return;const id=setTimeout(()=>setHide(true),4500);return()=>clearTimeout(id)},[S.flash,S.clock]);
<<<<<<< HEAD
 const caseTrainingTabs=['story','mail','logs','term','web','board',S.result?'report':'verdict'];
 const caseTrainingCopy=[
  ['Сюжет и цель','Сначала прочитайте описание инцидента и цель расследования. Зафиксируйте, что именно нужно выяснить.'],
  ['Почта','Откройте письма сотрудников. Сопоставьте отправителя, тему, ссылки и вложения с обстоятельствами инцидента. Если письмо выглядит подозрительно, проверьте его сведения и подтвердите вывод другими уликами.'],
=======
 const caseTrainingTabs=['story','logs','term','web','board',S.result?'report':'verdict'];
 const caseTrainingCopy=[
  ['Сюжет и цель','Сначала прочитайте описание инцидента и цель расследования. Зафиксируйте, что именно нужно выяснить.'],
>>>>>>> 318b7c16acf6baf99ca72f48ea7f5a802fc0d3d2
  ['Журналы событий','Откройте логи и ищите подозрительные события: необычные входы, действия и изменения. Найденную улику добавляйте кнопкой «В улики».'],
  ['Терминал','Проверяйте узел и выполняйте доступные команды. Сопоставляйте результаты с тем, что нашли в журналах.'],
  ['Браузер','Проверяйте домены и IP-адреса, связанные с инцидентом. Не делайте вывод по одному признаку — сверяйте данные с уликами.'],
  ['Доска улик','Просмотрите собранные материалы. Ищите связи между событиями и убедитесь, что ключевые факты подтверждают вашу версию.'],
  ['Вердикт и отчёт','Когда ключевые улики собраны, переходите к вердикту. Выберите обоснованный вывод и отправьте отчёт.']
 ];
 useEffect(()=>{try{if(!S.result&&localStorage.getItem('cq-case-training-v2')!=='done')setCaseTrainingStep(0);}catch{}},[]);
 useEffect(()=>{
  if(caseTrainingStep<0){setCaseTrainingSpot(null);return;}
  const tab=caseTrainingTabs[caseTrainingStep];setTab(tab);
  const selector=`.rail button[data-tab="${tab}"]`;let raf=0,tries=0;
  const measure=()=>{const el=document.querySelector(selector)||document.querySelector('.rail');if(!el&&tries++<20){raf=requestAnimationFrame(measure);return;}if(el){const r=el.getBoundingClientRect();setCaseTrainingSpot({left:Math.max(4,r.left-7),top:Math.max(4,r.top-7),width:Math.max(24,r.width+14),height:Math.max(24,r.height+14)});}};
  raf=requestAnimationFrame(measure);window.addEventListener('resize',measure);window.addEventListener('scroll',measure,true);
  return()=>{cancelAnimationFrame(raf);window.removeEventListener('resize',measure);window.removeEventListener('scroll',measure,true);};
 },[caseTrainingStep]);
 const finishCaseTraining=()=>{setCaseTrainingStep(-1);setCaseTrainingSpot(null);try{localStorage.setItem('cq-case-training-v2','done')}catch{}};
<<<<<<< HEAD
 const nextCaseTraining=()=>caseTrainingStep>=caseTrainingTabs.length-1?finishCaseTraining():setCaseTrainingStep(v=>v+1);
=======
 const nextCaseTraining=()=>caseTrainingStep>=5?finishCaseTraining():setCaseTrainingStep(v=>v+1);
>>>>>>> 318b7c16acf6baf99ca72f48ea7f5a802fc0d3d2
 let last='';
 return <div className="app game-fullscreen" ref={appRef} data-screen={current}>
  <header className="top" ref={topRef}>
   <button className="sm" onClick={onMenu} title="Прогресс дела сохранится, продолжить можно позже">← {back}</button>
   <h1><span className="caseno">Дело № {caseNo(S.p.key)}</span>{C.p.title}<small>{C.p.company}</small></h1>
   <div className="stats">
    <div className="stat"><span>Время в деле</span><b>{clk(S.clock)}</b></div>
    <div className="stat"><span>Ключевые улики</span><b>{n} из {list.length}</b></div>
    <div className="stat" title="Стартует с 15% и растёт только от неверных решений на развилках. Верные решения его не увеличивают."><span>Ущерб компании · развилки {Object.keys(S.dec).length} из {Object.keys(DECISIONS).length}</span><div className="line"><b>{d}%</b><div className="meter" role="img" aria-label={'Ущерб '+d+'%'}><i style={{width:d+'%'}}/></div></div></div>
    <button className="sm" onClick={()=>{setCaseTrainingStep(0);setNb(false);}}>Обучение</button>
   <button className="sm" aria-expanded={nb} onClick={()=>setNb(!nb)}><Icon n="note"/>Блокнот</button>
   </div>
  </header>
  <nav className="rail" aria-label="Инструменты">
   {tabs.map(([k,t,h,,g,ic])=>{const head=g!==last?<div className="grp" key={'g'+g}>{g}</div>:null;last=g;
    return <React.Fragment key={k}>{head}{k==='story'&&<button className="rail-map-return" type="button" data-map-nav aria-label="Вернуться на карту района" title="Вернуться на карту района" onClick={onMap}><Icon n="map"/><b>Карта района <span className="map-arrow" aria-hidden="true">↗</span></b></button>}<button data-tab={k} aria-current={current===k} onClick={()=>go(k)}><Icon n={ic}/><b>{t}{count[k]?<span className="cnt">{count[k]}</span>:null}</b><small>{h}</small></button></React.Fragment>})}
  </nav>
  <main className="main">
   {step&&<div className="next"><p><b>Что делать дальше</b>{step.text}</p><button className="pri sm" style={{visibility:current===step.to?'hidden':'visible'}} tabIndex={current===step.to?-1:0} onClick={()=>go(step.to)}>{step.cta}</button></div>}
   <div className="toast-wrap" role="status" aria-live="polite">{S.flash&&!hide&&<div className="toast pop">{S.flash}</div>}</div>
   <View C={C} S={S} dispatch={send} ui={ui} setUi={patch=>setUi(u=>({...u,...patch}))} go={go} onMenu={onMenu} onRestart={onRestart}/>
  </main>
  {caseTrainingStep>=0&&<div className="map-training map-training-spotlight case-training" role="dialog" aria-modal="true" aria-label="Обучение расследованию">
   {caseTrainingSpot&&<div className="training-spotlight" style={{left:caseTrainingSpot.left,top:caseTrainingSpot.top,width:caseTrainingSpot.width,height:caseTrainingSpot.height}}/>}
   <section className="training-card">
<<<<<<< HEAD
    <div className="training-kicker">FORENSIX · ОБУЧЕНИЕ РАССЛЕДОВАНИЮ · {caseTrainingStep+1}/{caseTrainingTabs.length}</div>
    <h2>{caseTrainingCopy[caseTrainingStep][0]}</h2><p>{caseTrainingCopy[caseTrainingStep][1]}</p>
    <div className="training-progress">{caseTrainingCopy.map((_,i)=><i key={i} className={i<=caseTrainingStep?'active':''}/>)}</div>
    <div className="training-actions"><button className="training-skip" onClick={finishCaseTraining}>Пропустить</button><button className="training-next" onClick={nextCaseTraining}>{caseTrainingStep===caseTrainingTabs.length-1?'Завершить':'Далее →'}</button></div>
=======
    <div className="training-kicker">FORENSIX · ОБУЧЕНИЕ РАССЛЕДОВАНИЮ · {caseTrainingStep+1}/6</div>
    <h2>{caseTrainingCopy[caseTrainingStep][0]}</h2><p>{caseTrainingCopy[caseTrainingStep][1]}</p>
    <div className="training-progress">{caseTrainingCopy.map((_,i)=><i key={i} className={i<=caseTrainingStep?'active':''}/>)}</div>
    <div className="training-actions"><button className="training-skip" onClick={finishCaseTraining}>Пропустить</button><button className="training-next" onClick={nextCaseTraining}>{caseTrainingStep===5?'Завершить':'Далее →'}</button></div>
>>>>>>> 318b7c16acf6baf99ca72f48ea7f5a802fc0d3d2
   </section>
  </div>}
  <Overlay C={C} S={S} dispatch={send}/>
  {nb?<Notebook C={C} S={S} onClose={()=>setNb(false)}/>:<Mascot C={C} S={S} dispatch={send} ai={ai} open={byte} setOpen={setByte}/>}
 </div>;
}
