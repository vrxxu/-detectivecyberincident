import {useState} from 'react';
import {TACTICS,TECH} from '../../../shared/scenario.js';
import {clk,core,fields,has,isReal,reportText} from '../../../shared/game.js';

export function Verdict({C,S,dispatch}){
 const [confirm,setConfirm]=useState(false);
 const n=core(C).filter(k=>has(S,k)).length,v=S.verdict;
 return <form className="card proto" onSubmit={e=>e.preventDefault()}>
  <h2>Протокол расследования</h2><p className="mut">Собрано ключевых улик: {n} из {core(C).length}. Ответьте на вопросы и выберите техники — после отправки дело закрывается, изменить ответы будет нельзя.</p>
  <h3 className="sec">1. Ответы по делу</h3>
  <div className="grid">{fields(C).map(f=><label className="field" key={f.id}>{f.label}
   {f.opts?<select data-v={f.id} value={v[f.id]||''} onChange={e=>dispatch({type:'answer',id:f.id,value:e.target.value})}><option value="">— выберите —</option>{f.opts.map(([k,t])=><option key={k} value={k}>{t}</option>)}</select>
   :<input data-v={f.id} value={v[f.id]||''} onChange={e=>dispatch({type:'answer',id:f.id,value:e.target.value})} placeholder="example.example" autoComplete="off"/>}</label>)}</div>
  <h3 className="sec">2. Какие техники MITRE ATT&amp;CK применил атакующий?</h3><p className="hint">Отметьте только те, что подтверждены уликами. Лишний выбор снижает баллы.</p>
  <div className="grid">{C.options.concat(has(S,'fallback')?['T1008']:[]).map(t=><label className="chk" key={t}><input type="checkbox" data-t={t} checked={v.tech.includes(t)} onChange={e=>dispatch({type:'tech',t,on:e.target.checked})}/><span><span className="mono">{t}</span> {TECH[t][1]} <span className="mut">({TECH[t][0]})</span></span></label>)}</div>
  <p className="badc" role="status" style={{marginTop:12,minHeight:'3.2em'}}>{confirm&&<>{n<core(C).length&&'Не все улики собраны. '}{Object.keys(S.dec).length<3&&'Не все решения приняты. '}Нажмите ещё раз, чтобы закрыть дело.</>}</p>
  <div className="row" style={{marginTop:12}}><button type="button" className="pri" data-submit onClick={()=>confirm?dispatch({type:'submit'}):setConfirm(true)}>{confirm?'Да, закрыть дело':'Отправить вердикт'}</button></div>
 </form>;
}

const NAMES={ev:'Улики',ans:'Ответы',mitre:'MITRE',dec:'Решения',bonus:'Бонусы',pen:'Штрафы'};
export function Report({C,S,onMenu,onRestart}){
 const r=S.result,[note,setNote]=useState(''),[raw,setRaw]=useState(false);
 const F=fields(C),sel=S.verdict.tech,text=reportText(C,S);
 const copy=()=>{const fail=()=>{setRaw(true);setNote('Скопируйте текст из поля вручную.')};navigator.clipboard?navigator.clipboard.writeText(text).then(()=>setNote('Отчёт скопирован.'),fail):fail()};
 const download=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/markdown'}));a.download='incident-report.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
 return <>
  <div className="card pop"><div className="row" style={{gap:20}}><div className="score">{r.score}</div><div style={{minWidth:0,flex:'1 1 220px'}}><span className="tag">Дело закрыто</span><h2 style={{marginTop:8}}>{r.ending[0]}</h2><p>{r.ending[1]}</p></div></div>
   <p className="mono">{Object.entries(r.parts).map(([k,v])=>`${NAMES[k]}: ${v}`).join(' · ')} · Ущерб: {r.damage}% · Время: {clk(S.clock)}</p>
   <div className="row"><button className="pri" onClick={copy}>Копировать отчёт</button><button onClick={download}>Скачать .md</button><button onClick={onRestart}>Пройти заново</button><button onClick={onMenu}>Другие дела</button><span role="status">{note}</span></div>
   {raw&&<textarea readOnly value={text} rows="8" style={{width:'100%',marginTop:10}} onFocus={e=>e.target.select()}/>}</div>
  <div className="card scroll"><h3>Разбор ответов</h3><table><tbody><tr><th>Вопрос</th><th>Ваш ответ</th><th>Верный ответ</th></tr>{F.map(f=><tr key={f.id}><td>{f.label}</td><td className={r.q[f.id]?'good':'badc'}>{r.q[f.id]?'✓':'✗'} {f.show(S.verdict[f.id])}</td><td>{f.show(C.answers[f.id])}</td></tr>)}</tbody></table></div>
  <div className="card"><h3>Матрица ATT&amp;CK этого дела</h3><p className="mut">Зелёная — названа верно, пунктир — пропущена, зачёркнутая — лишняя.</p>
   <div className="matrix">{TACTICS.map(tc=>{const l=[...new Set([...C.techniques,...sel])].filter(t=>TECH[t][0]===tc);return l.length?<div key={tc}><h4>{tc}</h4>{l.map(t=><div key={t} className={'cell '+(!isReal(C,S,t)?'fp':sel.includes(t)?'ok':'no')}><span className="mono">{t}</span><br/>{TECH[t][1]}</div>)}</div>:null})}</div></div>
  <div className="card"><h3>Цепочка атаки и защита</h3><table><tbody>{Object.entries(C.ev).filter(([k,e])=>!e.bonus||has(S,k)).map(([k,e])=><tr key={k}><td>{has(S,k)?<span className="good">найдено</span>:<span className="badc">пропущено</span>}</td><td><b>{e.title}</b><br/><span style={{wordBreak:'break-word'}}>{e.text}</span>{e.t&&<><br/><span className="mut">Как защититься: {TECH[e.t][2]}</span></>}</td></tr>)}</tbody></table></div>
 </>;
}
