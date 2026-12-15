import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {randomParams} from '../../../shared/scenario.js';
import {post,save} from '../api.js';
import Icon from './Icon.jsx';


// Надпись растягивается по textLength, и у букв остаются поля слева и справа, из-за чего
// она «съезжала» относительно текста ниже. Меряем реальные границы букв на canvas и сдвигаем
// строки так, чтобы первая буква начиналась ровно на левом краю колонки. Работает с любым шрифтом.
const WM=[['ДЕЖУРНЫЙ','l1',128],['АНАЛИТИК','l2',278]];
function useWordmark(ref){
 const [fit,setFit]=useState(null);
 useEffect(()=>{
  const measure=()=>{
   const t=ref.current?.querySelector('text');if(!t)return;
   const cs=getComputedStyle(t),ctx=document.createElement('canvas').getContext('2d');
   ctx.font=`${cs.fontWeight} 150px ${cs.fontFamily}`;
   const out={};
   for(const [word,cls] of WM){
    const m=ctx.measureText(word),l=-m.actualBoundingBoxLeft,ink=m.actualBoundingBoxRight-l;
    if(!(ink>0))return;
    out[cls]={x:-l*1000/ink,len:m.width*1000/ink};
   }
   setFit(out);
  };
  measure();
  document.fonts?.ready.then(measure);document.fonts?.addEventListener?.('loadingdone',measure);
  return()=>document.fonts?.removeEventListener?.('loadingdone',measure);
 },[ref]);
 return fit;
}

export default function Menu({ai,onStart,onResume,onRvb,onMap}){
 const wmRef=useRef(null),fit=useWordmark(wmRef);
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
 const [intro,setIntro]=useState(()=>{try{return localStorage.getItem('cq-home-training-v4')!=='done'}catch{return true}});
 const [introStep,setIntroStep]=useState(0);
 const introItems=[
  ['Добро пожаловать в FORENSIX','Вы — дежурный аналитик. Ваша задача — расследовать киберинциденты, собрать доказательства и защитить инфраструктуру. Это вводный маршрут по всему главному экрану.'],
  ['Главная панель','В верхней части экрана находится краткое описание смены и основная кнопка перехода к карте расследований. Если дело уже начато, здесь появится возможность продолжить его.'],
  ['Карта и поездки','На карте выбирайте доступный населённый пункт, изучайте досье и добирайтесь до отмеченного объекта на машине. Управление: W/S — движение, A/D — поворот, E — вход в объект.'],
  ['Расследование','Внутри дела изучайте почту, журналы, сайты и сетевые следы. Используйте терминал и браузер, чтобы проверить гипотезы и найти подтверждения.'],
  ['Улики и результат','Отмечайте только строки, которые действительно подтверждают действия атакующего. Затем ответьте на вопросы, определите техники MITRE ATT&CK и вынесите вердикт. Дополнительные режимы доступны в нижней части главной страницы.']
 ];
 useEffect(()=>{if(!intro)return;const old=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{document.body.style.overflow=old}},[intro]);
 const closeIntro=()=>{setIntro(false);try{localStorage.setItem('cq-home-training-v4','done')}catch{}};
 return <div className="menu" data-screen="menu">
  <header className="hero">
   <h1 className="wm">
    <span className="sr">Дежурный аналитик</span>
    <svg ref={wmRef} viewBox="0 0 1000 292" preserveAspectRatio="xMinYMid meet" aria-hidden="true" focusable="false">
     {WM.map(([word,cls,y])=><text key={cls} className={cls} x={fit?.[cls].x??0} y={y} fontSize="150" textLength={fit?.[cls].len??1000} lengthAdjust="spacingAndGlyphs">{word}</text>)}
    </svg>
   </h1>
   <p className="lead">Ночью сработала тревога. Прочтите журналы, разберите следы в терминале, докажите каждую ступень атаки уликой и вынесите вердикт. Все компании, домены и адреса вымышлены.</p>
   <div className="row">
    <button className="pri big start" data-start onClick={onMap} aria-label="Перейти к карте расследований">Открыть карту расследований</button>
    {resume&&<button className="big" onClick={()=>onResume(saved)}>Продолжить «{saved.p.title}»</button>}
   </div>
   <p className="startnote">Откроется карта района. Ведите машину клавишами <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> и заезжайте в посёлки с красными отметками: там ждёт расследование.</p>
  </header>
  <div className="home-guide-row"><span>ПЕРВЫЙ ВЫХОД НА СМЕНУ?</span><button type="button" onClick={()=>{setIntroStep(0);setIntro(true)}}>ОТКРЫТЬ ИНСТРУКТАЖ</button></div>
  <p className="uvhint"><Icon n="lamp"/>Включите УФ-лампу и проведите курсором по экрану: проявятся скрытые технические журналы. Выключить её можно кнопкой слева внизу.</p>
  <ol className="steps" aria-label="Как проходит дело">
   <li><b>Ищите следы</b><span>Читайте почту и журналы, вводите команды в терминале, проверяйте домены в браузере.</span></li>
   <li><b>Собирайте улики</b><span>Отмечайте строки, которые доказывают действия атакующего. Каждая лишняя отметка стоит 3 балла.</span></li>
   <li><b>Выносите вердикт</b><span>Ответьте на вопросы по делу и назовите техники MITRE&nbsp;ATT&amp;CK.</span></li>
  </ol>
  <h2 className="sect"><span className="eyebrow">вне очереди</span>Другие режимы</h2>
  <div className="cork two monitor-stickers">
   <article className="note case" style={{'--r':'0.9deg'}}>
    <span className="co mono">без номера · каждый раз новое</span>
    <h3>Дело из случайных техник</h3>
    <p>Каждый раз другая атака. С ИИ можно задать тему, например «атака на школу».</p>
    {ai?<input value={theme} onChange={e=>setTheme(e.target.value)} placeholder="Тема для ИИ (необязательно)" aria-label="Тема сценария"/>:<span className="hint">Для ИИ-генерации задайте на сервере ANTHROPIC_API_KEY.</span>}
    <div className="row">{ai&&<button className="pri" disabled={busy} onClick={generate}>Сгенерировать с ИИ</button>}<button className={ai?'':'pri'} onClick={()=>onStart(randomParams())}>Случайное дело</button></div>
    <span className="hint" role="status">{msg}</span>
   </article>
   <article className="note case" style={{'--r':'-1.2deg'}}>
    <span className="co mono">для двоих · 6 раундов</span>
    <h3>Red Team против Blue Team</h3>
    <p>Одна сторона нападает, другая защищается по цепочке атаки. Играть можно против компьютера, вдвоём на одном экране или по сети.</p>
    <button className="pri" onClick={onRvb}>Играть</button>
   </article>
  </div>
  {intro&&createPortal(<div className="home-training" role="dialog" aria-modal="true" aria-label="Полное обучение главному экрану">
   <section className="home-training-card home-training-full">
    <div className="training-kicker">FORENSIX · ПОЛНЫЙ ОБЗОР ГЛАВНОГО ЭКРАНА · {introStep+1}/{introItems.length}</div>
    <div className="home-training-layout"><div><span className="home-training-index">0{introStep+1}</span><h2>{introItems[introStep][0]}</h2></div><p>{introItems[introStep][1]}</p></div>
    <div className="training-progress">{introItems.map((_,i)=><i key={i} className={i<=introStep?'active':''}/>)}</div>
    <div className="training-actions"><button className="training-skip" onClick={closeIntro}>Пропустить инструктаж</button><button className="training-next" onClick={()=>introStep===introItems.length-1?closeIntro():setIntroStep(v=>v+1)}>{introStep===introItems.length-1?'Завершить':'Далее →'}</button></div>
   </section>
  </div>,document.body)}
 </div>;
}
