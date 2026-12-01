import {useLayoutEffect,useRef,useState} from 'react';

// Контейнер, который тянет красную нить между булавками [data-pin] в порядке разметки.
// Нить лежит под заметками и выходит из-под них к булавке, как на настоящей доске.
export default function Strings({children,className='',as:Tag='div'}){
 const box=useRef(null),[d,setD]=useState('');
 useLayoutEffect(()=>{
  const el=box.current;if(!el)return;
  const calc=()=>{
   const b=el.getBoundingClientRect(),pts=[...el.querySelectorAll('[data-pin]')].map(p=>{const r=p.getBoundingClientRect();return [r.left-b.left+r.width/2,r.top-b.top+r.height/2]});
   let s='';
   for(let i=1;i<pts.length;i++){
    const [x1,y1]=pts[i-1],[x2,y2]=pts[i],len=Math.hypot(x2-x1,y2-y1),sag=Math.min(64,len*.17);
    s+=`M${x1.toFixed(1)} ${y1.toFixed(1)}Q${((x1+x2)/2).toFixed(1)} ${((y1+y2)/2+sag).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
   }
   setD(s);
  };
  calc();
  const ro=new ResizeObserver(calc);ro.observe(el);
  document.fonts?.ready.then(calc).catch(()=>{});
  return ()=>ro.disconnect();
 },[children]);
 return <Tag ref={box} className={'strings '+className}>
  <svg className="threads" aria-hidden="true" focusable="false">{d&&<path d={d} pathLength="1"/>}</svg>
  {children}
 </Tag>;
}
