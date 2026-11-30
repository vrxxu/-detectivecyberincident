import {DECISIONS} from '../../../shared/scenario.js';

export default function Overlay({C,S,dispatch}){
 if(S.result)return null;
 if(S.overlay)return <div className="overlay"><div className="card pop" role="dialog" aria-modal="true"><h2>Последствия</h2><p>{S.overlay}</p><button className="pri" data-ok autoFocus onClick={()=>dispatch({type:'closeOverlay'})}>Продолжить расследование</button></div></div>;
 const k=S.queue[0];if(!k)return null;const d=DECISIONS[k];
 return <div className="overlay"><div className="card pop" role="dialog" aria-modal="true"><span className="tag">Развилка</span><h2 style={{marginTop:8}}>{d.title}</h2><p>{d.text(C)}</p>{d.opts.map(o=><button className="opt" key={o.id} data-o={o.id} onClick={()=>dispatch({type:'decide',k,id:o.id})}><b>{o.name}</b><span className="mut">{o.note}</span></button>)}</div></div>;
}
