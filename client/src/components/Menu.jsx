import {useEffect,useRef,useState} from 'react';
import {CASES,randomParams} from '../../../shared/scenario.js';
import {post,save} from '../api.js';

export default function Menu({ai,onStart,onResume,onRvb}){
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
 return <div className="menu">
  <h1>Дежурный аналитик</h1>
  <p className="lead">Вы работаете аналитиком безопасности. Ночью сработал алерт: нужно выяснить, как атакующий попал в сеть и что успел сделать. Все компании, домены и адреса вымышлены.</p>
  <ol className="steps" aria-label="Как проходит дело">
   <li><b>Ищите следы</b><span>Читайте почту и журналы, вводите команды в терминале, проверяйте домены в браузере.</span></li>
   <li><b>Собирайте улики</b><span>Отмечайте строки, которые доказывают действия атакующего. Каждая лишняя отметка стоит 3 балла.</span></li>
   <li><b>Выносите вердикт</b><span>Ответьте на вопросы по делу и назовите техники MITRE&nbsp;ATT&amp;CK.</span></li>
  </ol>
  {saved?.p&&!saved.result&&<div className="resume"><p><b>Есть незаконченное дело</b><br/><span className="mut">«{saved.p.title}»</span></p><button className="pri" onClick={()=>onResume(saved)}>Продолжить</button></div>}
  <h2>Выберите дело</h2>
  <div className="grid">{CASES.map(c=><div className="card case" key={c.key}><span><span className="tag">{c.level}</span></span><h3>{c.title}</h3><p className="mut">{c.company}. {c.brief}</p><button className="pri" data-case={c.key} onClick={()=>onStart({...c})}>Открыть дело</button></div>)}</div>
  <h2>Другие режимы</h2>
  <div className="grid">
   <div className="card case"><h3>Новое дело из случайных техник</h3><p className="mut">Каждый раз другая атака. С ИИ можно задать тему, например «атака на школу».</p>
    {ai?<input value={theme} onChange={e=>setTheme(e.target.value)} placeholder="Тема для ИИ (необязательно)" aria-label="Тема сценария"/>:<span className="hint">Для ИИ-генерации задайте на сервере ANTHROPIC_API_KEY.</span>}
    <div className="row">{ai&&<button className="pri" disabled={busy} onClick={generate}>Сгенерировать с ИИ</button>}<button onClick={()=>onStart(randomParams())}>Случайное дело</button></div>
    <span className="mut" role="status">{msg}</span></div>
   <div className="card case"><h3>Red Team против Blue Team</h3><p className="mut">Дуэль из 6 раундов по цепочке атаки: одна сторона нападает, другая защищается. Играть можно против компьютера, вдвоём на одном экране или по сети.</p><button className="pri" onClick={onRvb}>Играть</button></div>
  </div>
 </div>;
}
