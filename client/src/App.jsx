import {useEffect,useReducer,useState} from 'react';
import {reducer} from '../../shared/game.js';
import {save} from './api.js';
import Menu from './components/Menu.jsx';
import Game from './components/Game.jsx';
import Rvb from './components/Rvb.jsx';
import Lamp from './components/Lamp.jsx';

export default function App(){
 const [S,dispatch]=useReducer(reducer,null);
 const [screen,setScreen]=useState('menu');
 const [ai,setAi]=useState(false);
 const [game,setGame]=useState(0); // новый ключ сбрасывает вкладки и поля при новом деле
 useEffect(()=>{fetch('/api/status').then(r=>r.json()).then(j=>setAi(!!j.ai)).catch(()=>{})},[]);
 useEffect(()=>{if(S)save.set(S)},[S]);
 const open=action=>{dispatch(action);setGame(g=>g+1);setScreen('game');window.scrollTo(0,0)};
 const toMenu=()=>{dispatch({type:'quit'});setScreen('menu')};
 return <><Lamp/><main>
  {screen==='rvb'?<div className="menu rvb-page" data-screen="rvb"><Rvb onExit={()=>setScreen('menu')}/></div>
  :screen==='game'&&S?<Game key={game} S={S} dispatch={dispatch} ai={ai} onMenu={toMenu} onRestart={()=>open({type:'start',p:S.p})}/>
  :<Menu ai={ai} onStart={p=>open({type:'start',p})} onResume={state=>open({type:'load',state})} onRvb={()=>setScreen('rvb')}/>}
 </main></>;
}
