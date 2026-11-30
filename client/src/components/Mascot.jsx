import {useState} from 'react';
import {post} from '../api.js';

const Byte=()=><svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true"><line x1="24" y1="4" x2="24" y2="12" stroke="var(--acc)" strokeWidth="3"/><circle cx="24" cy="5" r="4" fill="var(--tag)"/><rect x="6" y="12" width="36" height="30" rx="9" fill="var(--acc)"/><rect x="11" y="19" width="26" height="13" rx="6" fill="#22333a"/><circle cx="18" cy="25" r="3" fill="#ecc566"/><circle cx="30" cy="25" r="3" fill="#ecc566"/><rect x="19" y="36" width="10" height="2" fill="var(--accfg)"/></svg>;

export default function Mascot({C,S,dispatch,ai,open,setOpen}){
 const [q,setQ]=useState(''),[answer,setAnswer]=useState(''),[busy,setBusy]=useState(false);
 async function ask(e){
  e.preventDefault();if(!q.trim()||busy)return;setBusy(true);setAnswer('Думаю…');
  try{const evidence=Object.keys(S.found).map(k=>C.ev[k].title+': '+C.ev[k].text).join('; ');setAnswer((await post('/api/ask',{question:q,evidence})).answer)}
  catch(err){setAnswer(err.message+'. Кнопка «Подсказка» работает всегда.')}
  setBusy(false);
 }
 return <div className="mascot">
  {open&&<div className="bubble"><div role="status">{S.bubble}</div>
   <div className="row" style={{marginTop:8}}>{!S.result&&<button className="sm pri" data-hint onClick={()=>dispatch({type:'hint'})}>Подсказка (−2)</button>}<button className="sm" onClick={()=>setOpen(false)}>Свернуть</button></div>
   {ai&&!S.result&&<><form className="url" style={{margin:'8px 0 0'}} onSubmit={ask}><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Спросить, например: что такое LSASS?" aria-label="Вопрос Байту"/><button className="sm" disabled={busy}>Спросить</button></form><div className="mail">{answer}</div></>}
  </div>}
  <button aria-label="Помощник Байт" aria-expanded={!!open} onClick={()=>setOpen(!open)}><Byte/>{open?'Скрыть помощь':'Нужна помощь?'}</button>
 </div>;
}
