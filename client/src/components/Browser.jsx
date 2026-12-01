import {useEffect,useState} from 'react';
import {TECH} from '../../../shared/scenario.js';
import {intelText,parseUrl} from '../../../shared/game.js';

function Search({site,placeholder,query,go}){
 const [v,setV]=useState(query);
 return <form className="url" onSubmit={e=>{e.preventDefault();go(site+'?q='+encodeURIComponent(v.trim()))}}><input value={v} onChange={e=>setV(e.target.value)} placeholder={placeholder} aria-label={placeholder}/><button className="pri">Найти</button></form>;
}
function Link({u,go,children}){return <button className="sm" onClick={()=>go(u)}>{children}</button>}

function Results({C,q,go}){
 const p=C.p,x=q.toLowerCase(),out=[];
 const add=(u,t,d)=>out.push(<p key={u}><Link u={u} go={go}>{t}</Link><br/><span className="mut">{d}</span></p>);
 if(p.company.toLowerCase().includes(x)||p.domain.includes(x)||C.staff.some(s=>(s[0]+s[2]).toLowerCase().includes(x)))add(p.domain,p.company+' — официальный сайт','Сотрудники и контакты.');
 if(p.bad.includes(x)||x===C.c2){add('intel.example?q='+encodeURIComponent(p.bad),'VirusScope: отчёт о '+p.bad,'Репутация домена.');add(p.bad,'Снимок страницы '+p.bad,'Открывается только в песочнице.')}
 if(/t1\d{3}|mitre|att/.test(x))add('attack.example?q='+encodeURIComponent(x.match(/t1\d{3}/)?.[0]||''),'Справочник ATT&CK','Техники и меры защиты.');
 return out.length?out:<p className="mut">Ничего не найдено. Попробуйте домен, IP или название компании.</p>;
}

function Page({C,url,go}){
 const p=C.p,[host,q]=parseUrl(url);
 if(host==='search.example')return <><h2>Поиск</h2><Search key={url} site={host} placeholder="Компания, домен, человек…" query={q} go={go}/>{q?<Results C={C} q={q} go={go}/>:<div className="row"><Link u={p.domain} go={go}>Сайт компании</Link><Link u="intel.example" go={go}>VirusScope: репутация</Link><Link u="whois.example" go={go}>Whois</Link><Link u="attack.example" go={go}>База ATT&amp;CK</Link></div>}</>;
 if(host==='intel.example'||host==='whois.example')return <><h2>{host==='intel.example'?'VirusScope':'Whois'}</h2><p className="mut">Проверка домена, IP или SHA-256.</p><Search key={url} site={host} placeholder="домен, IP или хеш" query={q} go={go}/>{q&&<pre className="mono mail">{intelText(C,q)}</pre>}</>;
 if(host==='attack.example')return <><h2>Справочник техник</h2><p className="mut">Краткая выжимка по матрице MITRE ATT&amp;CK. Полная версия: <a href="https://attack.mitre.org/" target="_blank" rel="noopener">attack.mitre.org</a></p><Search key={url} site={host} placeholder="номер или слово" query={q} go={go}/><div className="scroll"><table><tbody>{Object.entries(TECH).filter(([k,v])=>(k+v.join(' ')).toLowerCase().includes(q.toLowerCase())).map(([k,v])=><tr key={k}><td className="mono">{k}</td><td><b>{v[1]}</b><br/><span className="mut">{v[0]}. Защита: {v[2]}</span></td></tr>)}</tbody></table></div></>;
 if(host===p.domain)return <><h2>{p.company}</h2><p>Официальный сайт. Резервные копии и сервисы работают на поддоменах {p.domain}.</p><h3>Команда</h3><div className="scroll"><table><tbody>{C.staff.map(s=><tr key={s[2]+s[0]}><td>{s[0]}</td><td>{s[1]}</td><td className="mono">{s[2]}@{p.domain}</td></tr>)}</tbody></table></div></>;
 if(host===p.bad)return <><h2>Снимок из песочницы</h2><p>Домен {p.bad} открыт в изоляции. Страница изображает «портал обновлений», а по путям /gate и /u.ps1 отдаёт служебные ответы загрузчика. Сертификат выпущен 6 дней назад. IP: <span className="mono">{C.c2}</span>.</p></>;
 return <><h2>Страница не найдена</h2><p className="mut">В учебной сети нет узла {host}. <Link u="search.example" go={go}>Вернуться к поиску</Link></p></>;
}

export default function Browser({C,dispatch,ui,setUi}){
 const [addr,setAddr]=useState(ui.url);
 useEffect(()=>setAddr(ui.url),[ui.url]);
 const go=url=>{setUi({url});dispatch({type:'visit',url})};
 return <div className="card win">
  <form className="url" onSubmit={e=>{e.preventDefault();go(addr.trim().replace(/^https?:\/\//,'')||'search.example')}}><button type="button" onClick={()=>go('search.example')}>Домой</button><input value={addr} onChange={e=>setAddr(e.target.value)} aria-label="Адрес"/><button>Перейти</button></form>
  <Page C={C} url={ui.url} go={go}/>
 </div>;
}
