import {DECISIONS} from '../../../shared/scenario.js';
import {damage,option} from '../../../shared/game.js';

export default function Overlay({C,S,dispatch}){
 if(S.result)return null;
 if(S.overlay){
  const ks=Object.keys(S.dec),k=ks[ks.length-1],dmg=k?option(k,S.dec[k]).dmg:0;
  return <div className="overlay"><div className="card pop" role="dialog" aria-modal="true"><h2>Последствия</h2><p>{S.overlay}</p>
   <p className={dmg?'badc':'good'} style={{fontWeight:600}}>{dmg?`Ущерб компании вырос на ${dmg}%: теперь ${damage(S)}%.`:`Ущерб не вырос: решение верное, он остаётся ${damage(S)}%.`}</p>
   <button className="pri" data-ok autoFocus onClick={()=>dispatch({type:'closeOverlay'})}>Продолжить расследование</button></div></div>}
 const k=S.queue[0];if(!k)return null;const d=DECISIONS[k];
 return <div className="overlay"><div className="card pop" role="dialog" aria-modal="true"><span className="tag red">Срочно: развилка</span><h2 style={{marginTop:8}}>{d.title}</h2><p>{d.text(C)}</p>{d.opts.map(o=><button className="opt" key={o.id} data-o={o.id} onClick={()=>dispatch({type:'decide',k,id:o.id})}><b>{o.name}</b><span className="mut">{o.note}</span></button>)}</div></div>;
}
