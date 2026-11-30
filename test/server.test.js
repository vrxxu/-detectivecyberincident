import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {WebSocket} from 'ws';
import {createServer} from '../server/app.js';
import {createAI} from '../server/ai.js';

async function withServer(opts,fn){const s=createServer(opts);s.listen(0);await once(s,'listening');try{await fn('127.0.0.1:'+s.address().port)}finally{s.closeAllConnections();s.close()}}
const post=(host,url,body,type='application/json')=>fetch(`http://${host}${url}`,{method:'POST',headers:{'content-type':type},body});

test('без ключа ИИ отключён',()=>withServer({ai:createAI({})},async h=>{
 assert.deepEqual(await(await fetch(`http://${h}/api/status`)).json(),{ai:false});
 assert.equal((await post(h,'/api/scenario','{}')).status,503);
 assert.equal((await fetch(`http://${h}/../package.json`)).status,404);
}));
test('генерация сценария и вопрос маскоту (API подменён)',async()=>{
 const fetchImpl=async()=>({ok:true,json:async()=>({content:[{type:'text',text:'```json\n{"title":"Тест","vector":"web","persist":"cron","exfil":"dns"}\n```'}]})});
 await withServer({ai:createAI({apiKey:'test',fetchImpl}),limit:2},async h=>{
  const r=await(await post(h,'/api/scenario','{"theme":"школа"}')).json();assert.equal(r.params.title,'Тест');assert.equal(r.params.vector,'web');
  assert.equal((await post(h,'/api/ask','{"question":"что такое C2?"}')).status,200);
  assert.equal((await post(h,'/api/ask','{"question":"ещё"}')).status,429);
  assert.equal((await post(h,'/api/ask','{}','text/plain')).status,415);
 });
});
test('сетевая партия: выбор соперника скрыт до конца раунда',()=>withServer({ai:createAI({})},async h=>{
 const client=async()=>{const ws=new WebSocket(`ws://${h}/ws`),q=[],w=[];ws.on('message',d=>{const m=JSON.parse(d);w.length?w.shift()(m):q.push(m)});await once(ws,'open');
  return {ws,send:m=>ws.send(JSON.stringify(m)),next:()=>q.length?Promise.resolve(q.shift()):new Promise(r=>w.push(r))}};
 const a=await client(),b=await client();
 const both=async()=>[await a.next(),await b.next()];
 a.send({type:'join',room:'t1'});await a.next();b.send({type:'join',room:'t1'});await both();
 a.send({type:'role',side:'red'});await both();
 b.send({type:'role',side:'red'});assert.equal((await b.next()).type,'error');
 b.send({type:'role',side:'blue'});await both();
 a.send({type:'pick',c:[1],s:false});let [x,y]=await both();assert.equal(x.red.length,1);assert.equal(y.red.length,0);
 a.send({type:'pick',c:[2],s:false}); // второй ход до ответа соперника игнорируется
 b.send({type:'pick',c:[0],s:false});[x,y]=await both();assert.deepEqual(y.red,[{c:[1],s:false}]);assert.equal(x.red.length,1);
 for(let i=1;i<6;i++){a.send({type:'pick',c:[0],s:false});await both();b.send({type:'pick',c:[0],s:false});[x,y]=await both()}
 assert.equal(x.blue.length,6);a.send({type:'rematch'});[x,y]=await both();assert.equal(y.g,2);assert.equal(y.red.length,0);
 a.ws.close();assert.deepEqual((await b.next()).taken,['blue']);b.ws.close();
}));
