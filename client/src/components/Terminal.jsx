import {useEffect,useRef,useState} from 'react';
import {complete} from '../../../shared/game.js';

export default function Terminal({C,S,dispatch}){
 const [value,setValue]=useState(''),[pos,setPos]=useState(null);
 const box=useRef(null),input=useRef(null),hist=S.term.hist;
 // на телефоне автофокус открывает клавиатуру и сдвигает страницу, поэтому только с мышью
 useEffect(()=>{if(matchMedia('(pointer:fine)').matches)input.current?.focus({preventScroll:true})},[]);
 useEffect(()=>{box.current.scrollTop=box.current.scrollHeight},[S.term.lines]);
 const run=line=>{dispatch({type:'run',line});setPos(null)};
 function key(e){
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();if(!hist.length)return;const i=Math.max(0,Math.min(hist.length,(pos??hist.length)+(e.key==='ArrowUp'?-1:1)));setPos(i);setValue(hist[i]||'')}
  else if(e.key==='Tab'&&value){const c=complete(C,S,value);if(c){e.preventDefault();setValue(c)}}
 }
 return <>
  <div className="termwin"><div className="termbar">{S.term.host}: терминал аналитика</div>
  <div className="term" ref={box} onClick={()=>{if(!String(getSelection()))input.current.focus({preventScroll:true})}}>
   {S.term.lines.map(([k,t],i)=><pre key={i} className={k}>{t}</pre>)}
   <form className="prompt" onSubmit={e=>{e.preventDefault();run(value);setValue('')}}>
    <label className="c" htmlFor="tin">{S.term.host}$</label>
    <input id="tin" ref={input} value={value} onChange={e=>setValue(e.target.value)} onKeyDown={key} disabled={!!S.result} autoComplete="off" autoCapitalize="off" spellCheck="false"/>
   </form>
  </div></div>
  <p className="hint" style={{margin:'10px 0 6px'}}>Введите команду и нажмите Enter. Не знаете, с чего начать, — нажмите «help».</p>
  <div className="row">{['help','ls '+C.home,'ps',C.win?'autoruns':'crontab -l','netstat','memdump'].map(c=><button key={c} className="sm mono" onClick={()=>run(c)}>{c}</button>)}</div>
 </>;
}
