/* Сетевая игра. Сервер хранит ходы и не раскрывает выбор соперника до конца раунда. */
import {ROUNDS,validPick,resolved} from '../shared/rvb.js';
const SIDES=['red','blue'];

export function createRooms({maxRooms=200}={}){
 const rooms=new Map();
 const send=(ws,m)=>ws.readyState===1&&ws.send(JSON.stringify(m));
 function broadcast(room){
  const n=resolved(room),taken=[...room.clients.values()].filter(Boolean);
  for(const [ws,side] of room.clients){
   const view=s=>s===side?room[s]:room[s].slice(0,n);
   send(ws,{type:'state',room:room.code,side,taken,players:room.clients.size,g:room.g,red:view('red'),blue:view('blue')});
  }
 }
 return function connect(ws){
  let room=null;
  function leave(){if(!room)return;room.clients.delete(ws);if(room.clients.size)broadcast(room);else rooms.delete(room.code);room=null}
  ws.on('close',leave);ws.on('error',()=>{});
  ws.on('message',raw=>{
   let m;try{m=JSON.parse(raw)}catch{return}
   if(!m||typeof m!=='object')return;
   if(m.type==='join'){
    const code=String(m.room||'').toLowerCase().replace(/[^a-z0-9-]/g,'').slice(0,20);
    if(!code)return send(ws,{type:'error',msg:'Введите код комнаты латиницей или цифрами.'});
    leave();
    if(!rooms.has(code)){if(rooms.size>=maxRooms)return send(ws,{type:'error',msg:'Сервер занят, попробуйте позже.'});rooms.set(code,{code,g:1,red:[],blue:[],clients:new Map()})}
    room=rooms.get(code);
    if(room.clients.size>=20){room=null;return send(ws,{type:'error',msg:'В комнате слишком много участников.'})}
    room.clients.set(ws,null);return broadcast(room);
   }
   if(!room)return;
   const side=room.clients.get(ws);
   if(m.type==='role'){
    if(!SIDES.includes(m.side)||side)return;
    if([...room.clients.values()].includes(m.side))return send(ws,{type:'error',msg:'Эта сторона уже занята.'});
    room.clients.set(ws,m.side);
   }else if(m.type==='pick'){
    const pick={c:m.c,s:m.s};
    if(!side||!validPick(pick,side))return;
    if(room[side].length!==resolved(room)||room[side].length>=ROUNDS.length)return;
    if(pick.s&&room[side].some(x=>x.s))return;
    room[side].push(pick);
   }else if(m.type==='rematch'){
    if(!side||resolved(room)<ROUNDS.length)return;
    room.g++;room.red=[];room.blue=[];
   }else return;
   broadcast(room);
  });
 };
}
