import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {WebSocketServer} from 'ws';
import {createAI} from './ai.js';
import {createRooms} from './rooms.js';

const DIST=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','dist');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};

export function createServer({ai=createAI({apiKey:process.env.ANTHROPIC_API_KEY,model:process.env.ANTHROPIC_MODEL||undefined}),limit=10}={}){
 const hits=new Map();
 const limited=ip=>{const now=Date.now(),l=(hits.get(ip)||[]).filter(t=>now-t<60000);if(l.length>=limit)return true;l.push(now);hits.set(ip,l);if(hits.size>5000)hits.clear();return false};
 const json=(res,code,obj)=>{res.writeHead(code,{'content-type':'application/json; charset=utf-8'});res.end(JSON.stringify(obj))};
 async function body(req){let s='';for await(const c of req){s+=c;if(s.length>8000)throw Object.assign(new Error('Слишком большой запрос'),{status:413})}try{return JSON.parse(s||'{}')||{}}catch{throw Object.assign(new Error('Неверный JSON'),{status:400})}}
 async function api(req,res,url){
  if(url==='/api/status'&&req.method==='GET')return json(res,200,{ai:ai.enabled});
  if(req.method!=='POST'||!['/api/scenario','/api/ask'].includes(url))return json(res,404,{error:'Не найдено'});
  // JSON-заголовок не даёт чужим сайтам тратить ключ простой формой
  if(!String(req.headers['content-type']).startsWith('application/json'))return json(res,415,{error:'Нужен application/json'});
  if(!ai.enabled)return json(res,503,{error:'ИИ отключён: на сервере не задан ANTHROPIC_API_KEY'});
  if(limited(req.socket.remoteAddress))return json(res,429,{error:'Слишком много запросов, подождите минуту'});
  const b=await body(req);
  try{
   if(url==='/api/scenario')return json(res,200,{params:await ai.scenario(String(b.theme||'').slice(0,200))});
   const q=String(b.question||'').trim().slice(0,500);if(!q)return json(res,400,{error:'Пустой вопрос'});
   return json(res,200,{answer:await ai.ask(q,String(b.evidence||'').slice(0,2000))});
  }catch(e){console.error(e.message);return json(res,502,{error:'ИИ не ответил. Попробуйте ещё раз.'})}
 }
 const server=http.createServer(async(req,res)=>{
  try{
   const url=req.url.split('?')[0];
   if(url.startsWith('/api/'))return await api(req,res,url);
   // отдаём только известные файлы сборки
   const file={'/':'index.html','/index.html':'index.html','/app.js':'app.js','/app.css':'app.css'}[url];
   if(!file){res.writeHead(404);return res.end('Not found')}
   const data=await readFile(path.join(DIST,file)).catch(()=>null);
   if(!data){res.writeHead(503,{'content-type':'text/plain; charset=utf-8'});return res.end('Клиент не собран. Выполните: npm run build')}
   res.writeHead(200,{'content-type':TYPES[path.extname(file)],'x-content-type-options':'nosniff'});res.end(data);
  }catch(e){if(!res.headersSent)json(res,e.status||500,{error:e.status?e.message:'Ошибка сервера'})}
 });
 const wss=new WebSocketServer({server,path:'/ws',maxPayload:1024});
 wss.on('connection',createRooms());
 return server;
}
