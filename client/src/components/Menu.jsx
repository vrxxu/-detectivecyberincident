import {useEffect,useRef,useState} from 'react';
import {randomParams} from '../../../shared/scenario.js';
import {post,save} from '../api.js';
import Icon from './Icon.jsx';
import Strings from './Strings.jsx';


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
    <button className="pri big start" data-start onClick={onMap}>Начать</button>
    {resume&&<button className="big" onClick={()=>onResume(saved)}>Продолжить «{saved.p.title}»</button>}
   </div>
   <p className="startnote">Откроется карта района. Ведите машину клавишами <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> и заезжайте в посёлки с красными отметками: там ждёт расследование.</p>
  </header>
  <p className="uvhint"><Icon n="lamp"/>Включите УФ-лампу и проведите курсором по экрану: проявятся скрытые технические журналы. Выключить её можно кнопкой слева внизу.</p>
  <ol className="steps" aria-label="Как проходит дело">
   <li><b>Ищите следы</b><span>Читайте почту и журналы, вводите команды в терминале, проверяйте домены в браузере.</span></li>
   <li><b>Собирайте улики</b><span>Отмечайте строки, которые доказывают действия атакующего. Каждая лишняя отметка стоит 3 балла.</span></li>
   <li><b>Выносите вердикт</b><span>Ответьте на вопросы по делу и назовите техники MITRE&nbsp;ATT&amp;CK.</span></li>
  </ol>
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
