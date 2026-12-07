import {useEffect,useRef,useState} from 'react';
import {CASES,randomParams} from '../../../shared/scenario.js';
import {post,save} from '../api.js';
import caseNo from '../caseNo.js';
import Icon from './Icon.jsx';
import Strings from './Strings.jsx';
import MapScreen from './Map.jsx';

const LEVEL_STAMP={'Новичок':'допуск 1','Аналитик':'допуск 2','Эксперт':'допуск 3'};
const TILT=[-1.5,1.1,-0.7];

export default function Menu({ai,prog,onKm,onStart,onResume,onRvb,onMap}){
 const [theme,setTheme]=useState(''),[busy,setBusy]=useState(false),[msg,setMsg]=useState('');
 const [saved]=useState(()=>save.get());
 // ответ ИИ, пришедший после ухода из меню, игнорируется
 const alive=useRef(false);
 useEffect(()=>{alive.current=true;return ()=>{alive.current=false}},[]);
 async function generate(){
  setBusy(true);setMsg('Claude придумывает сценарий… обычно это до минуты.');
  try{const {params}=await post('/api/scenario',{theme});if(alive.current)onStart(params)}
  catch(e){setMsg(e.message+'. Можно взять случайный сценарий.')}
  setBusy(false);
 }
 const resume=saved?.p&&!saved.result;
 return <div className="menu" data-screen="menu">
  <header className="hero">
   <h1 className="wm">
    <span className="sr">Дежурный аналитик</span>
    <svg viewBox="0 0 1000 292" aria-hidden="true" focusable="false">
     <text className="l1" x="0" y="128" fontSize="150" textLength="1000" lengthAdjust="spacingAndGlyphs">ДЕЖУРНЫЙ</text>
     <text className="l2" x="0" y="278" fontSize="150" textLength="1000" lengthAdjust="spacingAndGlyphs">АНАЛИТИК</text>
    </svg>
   </h1>
   <p className="lead">Ночью сработала тревога. Прочтите журналы, разберите следы в терминале, докажите каждую ступень атаки уликой и вынесите вердикт. Все компании, домены и адреса вымышлены.</p>
   <div className="row">
    <button className="pri big" data-map onClick={onMap}>Карта района</button>
    <button className="big" data-start onClick={()=>onStart({...CASES[0]})}>Начать с первого дела</button>
    {resume&&<button className="big" onClick={()=>onResume(saved)}>Продолжить «{saved.p.title}»</button>}
    <a className="skip" href="#cases">Выбрать дело ↓</a>
   </div>
  </header>
  <p className="uvhint"><Icon n="lamp"/>Включите УФ-лампу и проведите курсором по экрану: проявятся скрытые технические журналы. Выключить её можно кнопкой слева внизу.</p>
  <ol className="steps" aria-label="Как проходит дело">
   <li><b>Ищите следы</b><span>Читайте почту и журналы, вводите команды в терминале, проверяйте домены в браузере.</span></li>
   <li><b>Собирайте улики</b><span>Отмечайте строки, которые доказывают действия атакующего. Каждая лишняя отметка стоит 3 балла.</span></li>
   <li><b>Выносите вердикт</b><span>Ответьте на вопросы по делу и назовите техники MITRE&nbsp;ATT&amp;CK.</span></li>
  </ol>
  <h2 id="cases" className="sect"><span className="eyebrow">в работе</span>Дела</h2>
  <p className="case-map-intro">Все расследования находятся на одной карте. Выберите отмеченный населённый пункт, изучите обстановку и отправляйтесь на место — новые дела будут открываться по мере продвижения по общей цепочке.</p>
  <MapScreen embedded prog={prog||{done:{},km:0}} saved={saved} onStart={p=>onStart({...p})} onResume={onResume} onMenu={()=>{}} onKm={onKm||(()=>{})}/>
  <div className="case-map-foot"><span className="mono">FORENSIX / CASE MAP</span><span>Выбирайте точку на карте, чтобы начать расследование</span></div>
  <h2 className="sect"><span className="eyebrow">вне очереди</span>Другие режимы</h2>
  <Strings className="cork two">
   <article className="note case" style={{'--r':'0.9deg'}}>
    <i className="pin" data-pin aria-hidden="true" style={{left:'52%'}}/>
    <span className="co mono">без номера · каждый раз новое</span>
    <h3>Дело из случайных техник</h3>
    <p>Каждый раз другая атака. С ИИ можно задать тему, например «атака на школу».</p>
    {ai?<input value={theme} onChange={e=>setTheme(e.target.value)} placeholder="Тема для ИИ (необязательно)" aria-label="Тема сценария"/>:<span className="hint">Для ИИ-генерации задайте на сервере ANTHROPIC_API_KEY.</span>}
    <div className="row">{ai&&<button className="pri" disabled={busy} onClick={generate}>Сгенерировать с ИИ</button>}<button className={ai?'':'pri'} onClick={()=>onStart(randomParams())}>Случайное дело</button></div>
    <span className="hint" role="status">{msg}</span>
   </article>
   <article className="note case" style={{'--r':'-1.2deg'}}>
    <i className="pin" data-pin aria-hidden="true" style={{left:'44%'}}/>
    <span className="co mono">для двоих · 6 раундов</span>
    <h3>Red Team против Blue Team</h3>
    <p>Одна сторона нападает, другая защищается по цепочке атаки. Играть можно против компьютера, вдвоём на одном экране или по сети.</p>
    <button className="pri" onClick={onRvb}>Играть</button>
   </article>
  </Strings>
 </div>;
}
