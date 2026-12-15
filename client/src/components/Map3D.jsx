import {forwardRef,useEffect,useImperativeHandle,useRef} from 'react';
import {createGame} from '../game3d/engine.js';

const SCALE=22;
const STATUS_LABEL={threat:'ТРЕБУЕТСЯ РАССЛЕДОВАНИЕ',ok:'ЗАЩИЩЕНО',part:'ЧАСТИЧНО ЗАЩИЩЕНО',lock:'ЗАКРЫТО ПО СЮЖЕТУ',quiet:'СПОКОЙНО',hub:'ШТАБ'};

const Map3D=forwardRef(function Map3D({initialPosition,initialHeading=-.62,selected,statuses,onSelect},ref){
 const host=useRef(null),game=useRef(null),arrow=useRef(null),selectRef=useRef(onSelect);
 selectRef.current=onSelect;
 useImperativeHandle(ref,()=>({
  setPosition(x,y,heading=0){return game.current?.setPosition(x*SCALE,y*SCALE,Math.PI-heading)||null;},
  drive(input,dt){return game.current?.drive(input,dt)||null;},
  speed(){return game.current?.speed?.()||0;},
  canMove(x,y){return game.current?game.current.canMoveMap(x,y):true;},
  nearestFreePosition(x,y){return game.current?.nearestFreeMap(x,y)||{x,y};},
  nearGoal(id){return game.current?.nearGoal(id)||false;},
  goalPosition(id){return game.current?.goalPosition(id)||null;}
 }),[]);
 useEffect(()=>{
  if(!host.current)return;
  const g=createGame({
   container:host.current,mode:'external',
   state:{x:initialPosition.x*SCALE,z:initialPosition.y*SCALE,h:Math.PI-initialHeading},
   target:selected,arrow:arrow.current,
   onEnter:()=>selectRef.current?.(selected)
  });
  game.current=g;
  return()=>{game.current=null;g.dispose();};
 },[]);
 useEffect(()=>{
  if(!game.current)return;
  game.current.setTarget(selected);
  const next={};
  for(const [id,value] of Object.entries(statuses||{})){
   next[id]={st:value,label:STATUS_LABEL[value]||'ОБЪЕКТ'};
  }
  game.current.setStates(next);
 },[selected,statuses]);
 return <div ref={host} className="g3d-host" aria-label="Интерактивная 3D-карта района"><div ref={arrow} className="g3d-target-arrow" aria-live="polite"><i>↑</i><span>СЛЕДУЮЩЕЕ ДЕЛО</span></div></div>;
});
export default Map3D;
