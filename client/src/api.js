export async function post(url,data){
 const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});
 const j=await r.json().catch(()=>({}));
 if(!r.ok)throw new Error(j.error||'Сервер недоступен');
 return j;
}
export const save={get(){try{return JSON.parse(localStorage.getItem('soc-save'))}catch{return null}},set(v){try{localStorage.setItem('soc-save',JSON.stringify(v))}catch{}}};
