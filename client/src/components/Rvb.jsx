import {useEffect,useRef,useState} from 'react';
import {ROUNDS,resolved,outcome,botPick} from '../../../shared/rvb.js';

// сервер принимает только латиницу, цифры и дефис (до 20 знаков), поэтому чистим ввод сразу
const norm=s=>s.toLowerCase().replace(/[^a-z0-9-]/g,'').slice(0,20);
const WORDS=['fox','owl','lynx','wolf','hawk','pike','crow','bear','otter','raven'];
const makeCode=()=>WORDS[Math.floor(Math.random()*WORDS.length)]+'-'+(100+Math.floor(Math.random()*900));
const fresh=(mode,side)=>({mode,side,red:[],blue:[],turn:'red',hand:mode==='hot'});

export default function Rvb({onExit}){
 const [G,setG]=useState(null);
 const [strong,setStrong]=useState(false),[first,setFirst]=useState(null);
 const [code,setCode]=useState(''),[msg,setMsg]=useState(''),[sent,setSent]=useState(false),[copied,setCopied]=useState(false);
 const copyCode=()=>{navigator.clipboard?.writeText(G.room).then(()=>{setCopied(true);setTimeout(()=>setCopied(false),1500)},()=>{})};
 const ws=useRef(null);
 const reset=()=>{setStrong(false);setFirst(null)};
 const close=()=>{const s=ws.current;ws.current=null;s?.close()};
 useEffect(()=>close,[]);
 const send=m=>ws.current?.readyState===1&&ws.current.send(JSON.stringify(m));

 function join(e){
  e.preventDefault();if(!code.trim())return;close();setMsg('Подключаемся…');
  const s=new WebSocket(`${location.protocol==='https:'?'wss':'ws'}://${location.host}/ws`);ws.current=s;
  s.onopen=()=>s.send(JSON.stringify({type:'join',room:code}));
  s.onmessage=ev=>{if(ws.current!==s)return;const m=JSON.parse(ev.data);if(m.type==='error')return setMsg(m.msg);setMsg('');setSent(false);setG({...m,mode:'online'})};
  s.onclose=()=>{if(ws.current===s){ws.current=null;setG(null);reset();setMsg('Связь с сервером потеряна. Войдите в комнату снова.')}};
 }
 const leave=()=>{close();setG(null);setMsg('');reset()};

 const head=<header className="top rvb-top"><button className="sm" onClick={()=>{close();onExit()}}>← Меню</button><h1><span className="caseno">КОМАНДНАЯ ОПЕРАЦИЯ</span>Red Team против Blue Team<small>Тактическое противостояние · атака и защита</small></h1></header>;
 if(!G)return <>{head}<p className="mut" style={{marginBottom:18}}>Red выбирает технику атаки, Blue — меру защиты. Ходы скрыты до конца раунда. Угадала защита — очки техники получает Blue, иначе Red. Один раз за партию: Red может удвоить ставку, Blue — прикрыть две техники сразу.</p>
  <div className="grid">
   <div className="card case"><h3>Против компьютера</h3><p className="mut">Выберите сторону.</p><div className="row"><button className="pri" data-bot="blue" onClick={()=>setG(fresh('bot','blue'))}>Я за Blue</button><button className="pri" data-bot="red" onClick={()=>setG(fresh('bot','red'))}>Я за Red</button></div></div>
   <div className="card case"><h3>Вдвоём за одним экраном</h3><p className="mut">Передавайте устройство между ходами.</p><button className="pri" data-hot onClick={()=>setG(fresh('hot',null))}>Начать</button></div>
   <div className="card case"><h3>По сети</h3>
    <ol className="how"><li>Нажмите «Создать код» или придумайте свой.</li><li>Отправьте код сопернику в любом мессенджере.</li><li>Соперник открывает эту же страницу, вводит код и нажимает «Войти». Вы тоже нажимаете «Войти».</li></ol>
    <form className="url" onSubmit={join}><input id="room" value={code} onChange={e=>setCode(norm(e.target.value))} placeholder="например fox-482" aria-label="Код комнаты" autoComplete="off" autoCapitalize="off" spellCheck="false" maxLength={20}/><button type="button" onClick={()=>setCode(makeCode())}>Создать код</button><button className="pri">Войти</button></form>
    <span className="hint">Код — латиница, цифры и дефис. Кто введёт тот же код, попадёт в вашу комнату.</span><span role="status" style={{minHeight:'1.5em'}}>{msg}</span></div>
  </div></>;

 const exit=<button data-exit onClick={leave}>Сменить режим</button>;
 const online=G.mode==='online';
 const top=online&&<div className="room"><span className="hint">Код комнаты</span><span className="tag">{G.room}</span><button className="sm" onClick={copyCode}>{copied?'Скопировано':'Скопировать код'}</button><span className={G.players<2?'badc':'good'}>{G.players<2?'Соперника ещё нет: отправьте ему этот код.':'Соперник подключён.'}</span>{msg&&<span>{msg}</span>}</div>;
 if(online&&!G.side)return <>{head}{top}<p className="mut">Red атакует, Blue защищается. Выберите сторону — вторая достанется сопернику.</p><div className="row">{['red','blue'].map(s=><button key={s} className="pri" data-role={s} disabled={G.taken.includes(s)} onClick={()=>send({type:'role',side:s})}>Играть за {s==='red'?'Red':'Blue'}</button>)}{exit}</div></>;

 const n=resolved(G);let R=0,B=0;
 const hist=Array.from({length:n},(_,i)=>{const o=outcome(G,i);R+=o.red;B+=o.blue;return <tr key={i}><td>{i+1}. {ROUNDS[i].n}</td><td>{o.t[0]} <span className="mono mut">{o.t[2]}</span>{G.red[i].s&&<> <span className="tag">×2</span></>}</td><td>{G.blue[i].c.map(c=>ROUNDS[i].blue[c]).join(' + ')}</td><td className={o.caught?'good':'badc'}>{o.caught?'Blue +'+o.blue:'Red +'+o.red}</td></tr>}).reverse();
 const score=<div className="row" style={{marginBottom:12}}><span className="tag red">Red {R}</span><span className="tag blue">Blue {B}</span><span className="sp"/>{exit}</div>;
 const table=n>0&&<div className="card scroll"><table><tbody><tr><th>Раунд</th><th>Атака</th><th>Защита</th><th>Итог</th></tr>{hist}</tbody></table></div>;
 if(G.mode==='hot'&&G.hand&&n<6)return <>{head}{score}<div className="card"><h3>Передайте устройство: ход {G.turn==='red'?'Red':'Blue'}</h3><p className="mut">Соперник не должен видеть ваш выбор.</p><button className="pri" data-ready onClick={()=>setG({...G,hand:false})}>Я готов</button></div>{table}</>;
 if(n>=6)return <>{head}{score}<div className="card"><h2>{R>B?'Победа Red Team':B>R?'Победа Blue Team':'Ничья'}</h2><p>Счёт {R} : {B}.</p><button className="pri" data-rematch onClick={()=>{reset();online?send({type:'rematch'}):setG(fresh(G.mode,G.side))}}>Новая партия</button></div>{table}</>;

 const side=G.mode==='hot'?G.turn:G.side,waiting=online&&(G[side].length>n||sent),i=Math.min(G[side].length,5),round=ROUNDS[i],used=G[side].some(x=>x.s),boost=strong&&!used;
 function choose(k){
  let pick={c:[k],s:boost};
  if(side==='blue'&&boost){if(first===null)return setFirst(k);if(first===k)return setFirst(null);pick={c:[first,k],s:true}}
  reset();
  if(online){setSent(true);return send({type:'pick',...pick})}
  const next={...G,[side]:[...G[side],pick]};
  if(G.mode==='bot'){const o=side==='red'?'blue':'red';next[o]=[...G[o],botPick(G,o)]}
  else{next.turn=side==='red'?'blue':'red';next.hand=true}
  setG(next);
 }
 return <>{head}{top}{score}
  {waiting?<div className="card">Ход принят. Ждём соперника…</div>:<div className="card"><h3>Раунд {i+1}/6: {round.n}. Вы — {side==='red'?'Red (атака)':'Blue (защита)'}</h3>
   {round[side].map((x,k)=><button className="opt" key={i+':'+k} data-n={k} aria-pressed={first===k} onClick={()=>choose(k)}><b>{side==='red'?x[0]:x}{first===k?' ✓':''}</b>{side==='red'?<span className="mut">{x[2]} · ценность {x[1]}</span>:<span className="mut">Останавливает: {round.red[k][0]} ({round.red[k][1]} очк.)</span>}</button>)}
   <label className="chk" style={{marginTop:10}}><input type="checkbox" id="strong" checked={boost} disabled={used} onChange={e=>{setStrong(e.target.checked);setFirst(null)}}/><span>{side==='red'?'Рискованный манёвр: двойные очки при успехе':'Усиленный мониторинг: выберите две меры'} {used?'(уже использовано)':'(один раз)'}</span></label><p className="hint" style={{minHeight:'1.5em',margin:'8px 0 0'}}>{boost&&side==='blue'?(first===null?'Выберите первую меру из двух.':'Теперь выберите вторую меру.'):''}</p></div>}
  {table}</>;
}
