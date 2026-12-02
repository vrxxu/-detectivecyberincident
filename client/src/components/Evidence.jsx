import {TACTICS,TECH} from '../../../shared/scenario.js';
import {clk,core,has,mails,openSources} from '../../../shared/game.js';
import Icon from './Icon.jsx';
import Strings from './Strings.jsx';

export function Story({C,S,go}){
 const list=core(C),log=S.story.filter(([,x])=>x!==C.p.brief);
 return <>
  <div className="grid"><div className="card file"><h2>{C.p.title}</h2><p>{C.p.brief}</p><p className="mut">Ущерб компании стартует с 15% и растёт только от неверных решений на трёх развилках в ходе дела. Верный выбор его не увеличивает. Улики и точные ответы дают баллы.</p><p className="mut">Организация: {C.p.company}. Домен: <span className="mono">{C.p.domain}</span>. Ответственный за {C.ws}: {C.p.victim}, {C.p.role}.</p><button className="pri" onClick={()=>go('logs')}>Начать с журналов</button></div>
  <div className="card"><h3>Что нужно доказать: найдено {list.filter(k=>has(S,k)).length} из {list.length}</h3><p className="hint">Каждая цель закрывается уликой из журналов, терминала или браузера.</p>{list.map(k=><div className={'goal'+(has(S,k)?' done':'')} key={k}>{has(S,k)?<i className="good" aria-label="найдено">✓</i>:<i className="mut" aria-label="не найдено">○</i>}<span className={has(S,k)?'':'mut'}>{C.ev[k].title}</span></div>)}</div></div>
  <div className="card timeline"><h3>Хроника расследования</h3>{log.length?<table><tbody>{log.map(([t,x],i)=><tr key={i}><td className="mono">{clk(t)}</td><td>{x}</td></tr>).reverse()}</tbody></table>:<p className="mut" style={{margin:0}}>Пока пусто. Здесь появятся улики и последствия ваших решений.</p>}</div>
 </>;
}

export function Mail({C,dispatch,ui,setUi}){
 const m=mails(C),c=m[ui.mail]||m[0];
 return <div className="grid">
  <div className="card mails">{m.map((x,i)=><button className="opt" key={i} aria-current={i===ui.mail} onClick={()=>setUi({mail:i})}><b>{x.subj}</b><span className="mut mono">{x.from}</span></button>)}</div>
  <div className="card letter"><h3>{c.subj}</h3><p className="mono mut">От: {c.from}</p><div className="mail">{c.body}</div>
   {c.head&&<details style={{marginTop:12}}><summary>Заголовки письма</summary><pre className="mono mail">{c.head}</pre></details>}
   <div className="row" style={{marginTop:12}}><button onClick={()=>dispatch({type:'reportMail',i:ui.mail})}>Пометить как точку входа</button><span className="hint">Нажмите, если это письмо и есть начало атаки.</span></div></div>
 </div>;
}

export function Logs({C,S,dispatch,ui,setUi}){
 const open=openSources(C,S),s=open.find(x=>x.id===ui.src)||open[0],q=ui.log.toLowerCase();
 const rows=s.rows.filter(r=>(!r.cond||r.cond(S))&&(r.t+' '+r.host+' '+r.msg).toLowerCase().includes(q));
 return <>
  <p className="hint" style={{margin:'0 0 10px'}}>Читайте строки журнала и ищите действия атакующего. Нашли подозрительную — нажмите «В улики». Ошибочная отметка стоит 3 балла.</p>
  <div className="srcs">{C.sources.map(x=>open.includes(x)?<button key={x.id} data-src={x.id} className="sm" aria-pressed={x===s} onClick={()=>setUi({src:x.id,log:''})}>{x.name}</button>:<span key={x.id} className="lock" title={'Откроется после улики «'+C.ev[x.need].title+'»'}><i aria-hidden="true">🔒</i> {x.name}</span>)}</div>
  {C.sources.some(x=>!open.includes(x))&&<p className="hint">Закрытые источники откроются, когда вы найдёте улики: {C.sources.filter(x=>!open.includes(x)).map(x=>'«'+C.ev[x.need].title+'»').join(', ')}.</p>}
  <input value={ui.log} onChange={e=>setUi({log:e.target.value})} placeholder="Фильтр: адрес, пользователь, процесс…" aria-label="Фильтр журнала" style={{width:'100%',marginBottom:10}}/>
  <div className="card scroll logbox"><table className="logs"><tbody>
   <tr><th>Время</th><th>Узел</th><th>Событие</th><th className="act"><span className="sr">Действие</span></th></tr>
   {rows.map(r=>{const key=s.id+':'+r.id,m=S.marked[key];return <tr key={key} className={m===1?'hit':m===-1?'miss':''}><td>{r.t}</td><td>{r.host}</td><td className="m">{r.msg}</td><td className="act">{m===1?<span className="tag">улика</span>:m===-1?<span className="mut">шум</span>:<button className="sm" data-row={key} disabled={!!S.result} onClick={()=>dispatch({type:'flag',sid:s.id,rid:r.id})}><Icon n="pin"/>В улики</button>}</td></tr>})}
   {!rows.length&&<tr><td colSpan="4">Ничего не найдено. Измените фильтр.</td></tr>}
  </tbody></table></div>
  
 </>;
}

export function Board({C,S}){
 const order=k=>TACTICS.indexOf(TECH[C.ev[k].t]?.[0]),found=Object.keys(S.found),list=core(C);
 const missing=list.filter(k=>!has(S,k)).length;
 return <>
  <div className="pips" style={{marginBottom:14}} role="img" aria-label="Прогресс по ключевым уликам">{list.map(k=><span key={k} className={'pip'+(has(S,k)?' on':'')}/>)}</div>
  <div className="board">
   {!found.length&&<p className="mut" style={{margin:'0 0 18px'}}>Доска пуста. Отметьте первую подозрительную строку в разделе «Логи», и она появится здесь. Красная нить свяжет улики в порядке атаки.</p>}
   <Strings className="grid">
    {[...found].sort((a,b)=>order(a)-order(b)).map((k,i)=>{const e=C.ev[k];return <div className="clue pop" key={k} style={{'--r':(i%2?1.2:-1.1)+'deg'}}><i className="pin" data-pin aria-hidden="true" style={{left:(36+(i*19)%30)+'%'}}/><span className="tag">№{found.indexOf(k)+1}</span> <b>{e.title}</b><p className="mono" style={{margin:'8px 0',wordBreak:'break-word'}}>{e.text}</p><span className="mut">{e.t?`${e.t} · ${TECH[e.t][0]}`:'Индикатор / артефакт'}{e.bonus?' · бонус':''}</span></div>})}
    {Array.from({length:missing},(_,i)=><div className="clue slot" key={'s'+i} aria-label="Улика ещё не найдена"><i className="pin off" aria-hidden="true"/><span className="hint">Ещё не найдено</span></div>)}
   </Strings>
  </div>
 </>;
}
