import {useEffect,useMemo,useRef,useState} from 'react';
import {DECISIONS,buildScenario} from '../../../shared/scenario.js';
import {clk,core,damage,has} from '../../../shared/game.js';
import {Story,Mail,Logs,Board} from './Evidence.jsx';
import Terminal from './Terminal.jsx';
import Browser from './Browser.jsx';
import {Verdict,Report} from './Verdict.jsx';
import Mascot from './Mascot.jsx';
import Overlay from './Overlay.jsx';

// [ключ, название, пояснение, экран, группа]
const TABS=[
 ['story','Сюжет','Задача и хроника',Story,'Начало'],
 ['mail','Почта','Письма сотрудников',Mail,'Искать следы'],
 ['logs','Логи','Здесь отмечают улики',Logs,'Искать следы'],
 ['term','Терминал','Команды на узле',Terminal,'Искать следы'],
 ['web','Браузер','Проверка доменов и IP',Browser,'Искать следы'],
 ['board','Улики','Что уже найдено',Board,'Итог'],
 ['verdict','Вердикт','Закрыть дело',Verdict,'Итог']];
const REPORT=['report','Отчёт','Разбор дела',Report,'Итог'];

// подсказка новичку: что сделать прямо сейчас
function nextStep(C,S){
 if(S.result)return null;
 const list=core(C),n=list.filter(k=>has(S,k)).length;
 if(!Object.keys(S.found).length)return {text:C.p.vector==='phish'?'Откройте «Почту» или «Логи» и найдите, как атакующий попал внутрь. Подозрительную строку отметьте кнопкой «В улики».':'Откройте «Логи» и найдите первую подозрительную строку. Отметьте её кнопкой «В улики».',to:'logs',cta:'Открыть логи'};
 if(n<list.length)return {text:`Найдено ключевых улик: ${n} из ${list.length}. Ищите дальше в логах, терминале и браузере.`,to:'logs',cta:'К логам'};
 return {text:'Все ключевые улики собраны. Можно выносить вердикт.',to:'verdict',cta:'К вердикту'};
}

export default function Game({S,dispatch,ai,onMenu,onRestart}){
 const C=useMemo(()=>buildScenario(S.p),[S.p]);
 const [tab,setTab]=useState('story');
 // состояние вкладок живёт здесь, чтобы переживать переключения
 const [ui,setUi]=useState({src:'gate',log:'',mail:0,url:'search.example'});
 const [byte,setByte]=useState(()=>window.innerWidth>=900);
 const tabs=S.result?[...TABS.slice(0,6),REPORT]:TABS;
 const current=S.result&&tab==='verdict'?'report':tab;
 const View=(tabs.find(t=>t[0]===current)||tabs[0])[3];
 const go=t=>{setTab(t);dispatch({type:'clearFlash'});if(window.innerWidth<900)setByte(false);if(window.scrollY>0)window.scrollTo(0,0)};
 const send=a=>{if(a.type==='hint')setByte(true);if(a.type==='submit')window.scrollTo(0,0);dispatch(a)};
 const d=damage(S),list=core(C),n=list.filter(k=>has(S,k)).length,step=nextStep(C,S);
 const topRef=useRef(null),appRef=useRef(null),[hide,setHide]=useState(false);
 // высота шапки нужна боковой панели, чтобы она не заезжала под шапку
 useEffect(()=>{const t=topRef.current,a=appRef.current;if(!t||!a)return;const set=()=>a.style.setProperty('--top-h',t.offsetHeight+'px');set();const ro=new ResizeObserver(set);ro.observe(t);return()=>ro.disconnect()},[]);
 // уведомление висит поверх страницы и сам исчезает, поэтому не двигает содержимое
 useEffect(()=>{setHide(false);if(!S.flash)return;const id=setTimeout(()=>setHide(true),4500);return()=>clearTimeout(id)},[S.flash,S.clock]);
 const count={mail:null,board:Object.keys(S.found).length||null};
 let last='';
 return <div className="app" ref={appRef}>
  <header className="top" ref={topRef}>
   <button className="sm" onClick={onMenu} title="Прогресс дела сохранится, продолжить можно из меню">← Меню</button>
   <h1>{C.p.title}<small>{C.p.company}</small></h1>
   <div className="stats">
    <div className="stat"><span>Время в деле</span><b>{clk(S.clock)}</b></div>
    <div className="stat"><span>Ключевые улики</span><b>{n} из {list.length}</b></div>
    <div className="stat" title="Стартует с 15% и растёт только от неверных решений на развилках. Верные решения его не увеличивают."><span>Ущерб компании · развилки {Object.keys(S.dec).length} из {Object.keys(DECISIONS).length}</span><div className="line"><b>{d}%</b><div className="meter" role="img" aria-label={'Ущерб '+d+'%'}><i style={{width:d+'%'}}/></div></div></div>
   </div>
  </header>
  <nav className="rail" aria-label="Инструменты">
   {tabs.map(([k,t,h,,g])=>{const head=g!==last?<div className="grp" key={'g'+g}>{g}</div>:null;last=g;
    return [head,<button key={k} data-tab={k} aria-current={current===k} onClick={()=>go(k)}><b>{t}{count[k]?<span className="cnt">{count[k]}</span>:null}</b><small>{h}</small></button>]})}
  </nav>
  <main className="main">
   {step&&<div className="next"><p><b>Что делать дальше</b>{step.text}</p><button className="pri sm" style={{visibility:current===step.to?'hidden':'visible'}} tabIndex={current===step.to?-1:0} onClick={()=>go(step.to)}>{step.cta}</button></div>}
   <div className="toast-wrap" role="status" aria-live="polite">{S.flash&&!hide&&<div className="toast pop">{S.flash}</div>}</div>
   <View C={C} S={S} dispatch={send} ui={ui} setUi={patch=>setUi(u=>({...u,...patch}))} go={go} onMenu={onMenu} onRestart={onRestart}/>
  </main>
  <Overlay C={C} S={S} dispatch={send}/>
  <Mascot C={C} S={S} dispatch={send} ai={ai} open={byte} setOpen={setByte}/>
 </div>;
}
