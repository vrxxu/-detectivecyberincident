import {useEffect,useReducer,useState} from 'react';
import {reducer} from '../../shared/game.js';
import {save} from './api.js';
import Menu from './components/Menu.jsx';
import Game from './components/Game.jsx';
import Rvb from './components/Rvb.jsx';
import Lamp from './components/Lamp.jsx';
import MapScreen from './components/Map.jsx';
import {MAP_KEYS} from '../../shared/map.js';

const loadProg=()=>{try{const p=JSON.parse(localStorage.getItem('cq-map'));return{done:p?.done||{},km:p?.km||0}}catch{return{done:{},km:0}}};

export default function App(){
 const [S,dispatch]=useReducer(reducer,null);
 const [screen,setScreen]=useState('menu');
 const [ai,setAi]=useState(false);
 const [game,setGame]=useState(0); // новый ключ сбрасывает вкладки и поля при новом деле
 useEffect(()=>{fetch('/api/status').then(r=>r.json()).then(j=>setAi(!!j.ai)).catch(()=>{})},[]);
 useEffect(()=>{if(S)save.set(S)},[S]);
 const [prog,setProg]=useState(loadProg);
 const [origin,setOrigin]=useState('menu'); // откуда открыто дело: меню или карта
 const [mapReturn,setMapReturn]=useState('menu');
 useEffect(()=>{try{localStorage.setItem('cq-map',JSON.stringify(prog))}catch{}},[prog]);
 useEffect(()=>{ // итог дела на карте запоминается в прогрессе
  const k=S?.p?.key,r=S?.result;if(!r||!MAP_KEYS.includes(k))return;
  setProg(p=>p.done[k]?.score>=r.score?p:{...p,done:{...p.done,[k]:{score:r.score,ending:r.ending[0]}}});
 },[S?.result]);
 const open=(action,from='menu')=>{dispatch(action);setOrigin(from);setGame(g=>g+1);setScreen('game');window.scrollTo(0,0)};
 const toMenu=()=>{dispatch({type:'quit'});setScreen(origin);window.scrollTo(0,0)};
 return <><Lamp/><main>
  {screen==='rvb'?<div className="menu rvb-page" data-screen="rvb"><Rvb onExit={()=>setScreen('menu')}/></div>
  :screen==='map'?<MapScreen prog={prog} saved={save.get()} onStart={p=>open({type:'start',p},'map')} onResume={state=>open({type:'load',state},'map')} onMenu={()=>setScreen(mapReturn)} onKm={km=>setProg(p=>({...p,km:p.km+km}))}/>
  :screen==='game'&&S?<Game key={game} S={S} dispatch={dispatch} ai={ai} back={origin==='map'?'К карте':'Меню'} onMenu={toMenu} onMap={()=>{setMapReturn('game');setScreen('map')}} onRestart={()=>open({type:'start',p:S.p},origin)}/>
  :<Menu ai={ai} prog={prog} onKm={km=>setProg(p=>({...p,km:p.km+km}))} onStart={p=>open({type:'start',p})} onResume={state=>open({type:'load',state})} onRvb={()=>setScreen('rvb')} onMap={()=>{setMapReturn('menu');setScreen('map')}}/>}
 </main></>;
}
