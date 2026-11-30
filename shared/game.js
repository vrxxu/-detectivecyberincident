/* Игровая логика без привязки к интерфейсу. Функции меняют переданную копию состояния S. */
import {VECTORS,EXFIL,TECH,DECISIONS,buildScenario,fakeSha} from './scenario.js';

export const clk=m=>String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
export const core=C=>Object.keys(C.ev).filter(k=>!C.ev[k].bonus);
export const has=(S,k)=>S.found[k]!==undefined;
export const option=(k,id)=>DECISIONS[k].opts.find(o=>o.id===id);
export const damage=S=>Math.min(100,15+Object.entries(S.dec).reduce((a,[k,v])=>a+option(k,v).dmg,0));

export function newState(p){
 return {p,found:{},marked:{},dec:{},queue:[],story:[[195,p.brief]],clock:195,wrong:0,hints:0,hintLvl:{},overlay:null,flash:'',
  bubble:'Привет, я Байт. Начните с журнала'+(p.vector==='phish'?' почтового шлюза или самой почты.':' в разделе «Логи».'),
  term:{lines:[['o','Учебная консоль расследования. Введите help.']],host:'analyst',cwd:'/home/analyst',hist:[]},verdict:{tech:[]},result:null};
}

export function addEv(C,S,id){
 if(has(S,id)||S.result)return false;
 S.found[id]=S.clock;S.story.push([S.clock,`Улика: ${C.ev[id].title}. ${C.ev[id].text}`]);
 const n=Object.keys(S.found).length,opened=C.sources.find(s=>s.need===id);
 S.bubble=`Улика №${n}: ${C.ev[id].title}!`+(opened?` Открылся журнал «${opened.name}».`:'')+(core(C).every(k=>has(S,k))?' Цепочка собрана — пора выносить вердикт.':'');
 S.flash=`Улика №${n} добавлена: ${C.ev[id].title}`;
 for(const [k,d] of Object.entries(DECISIONS))if(d.after===id&&!S.dec[k])S.queue.push(k);
 return true;
}

export const openSources=(C,S)=>C.sources.filter(s=>!s.need||has(S,s.need));
export function flag(C,S,sid,rid){
 const key=sid+':'+rid,src=openSources(C,S).find(s=>s.id===sid),r=src?.rows.find(r=>r.id===rid&&(!r.cond||r.cond(S)));
 if(!r||S.marked[key]||S.result)return;
 S.clock+=5;
 if(r.ev){S.marked[key]=1;if(!addEv(C,S,r.ev))S.flash='Эта улика уже есть в деле — строка её подтверждает.'}
 else{S.marked[key]=-1;S.wrong++;S.flash='Не улика (−3 балла). '+r.why;S.bubble=r.why}
}

export function mails(C){
 const p=C.p,m=[{from:'siem@'+p.domain,subj:'[АЛЕРТ] Ночная активность',body:`Автоматическое оповещение.\nЗамечена нетипичная активность, связанная с узлом ${C.ws}. Назначено дежурному аналитику.`},
 {from:'d.orlov@'+p.domain,subj:'Заявка #218: обслуживание',body:`Коллеги, сегодня с 02:00 обновляю ${C.srv} под своей учёткой d.orlov. SRV-BACKUP, как обычно, копирует данные на backup.${p.domain} в 01:00.\nСервисные учётки (${C.svc}, svc_monitor) интерактивно не используются.`}];
 if(p.vector==='phish')m.push({from:'billing@'+p.bad,subj:p.subject,body:p.body+'\n\n[Вложение: akt_sverki.docm]',phish:true,head:`Return-Path: <bounce@${p.bad}>\nReceived: from unknown (${C.atk})\nAuthentication-Results: spf=softfail; dkim=none; dmarc=fail\nReply-To: refund.dept@freemail.example`});
 else m.push({from:p.login+'@'+p.domain,subj:'Ничего не запускал',body:p.vector==='rdp'?'Ночью я спал. Кстати, удалённый стол на моём компьютере открыт наружу, чтобы работать из дома.':'Никаких релизов ночью не было. Разве что у нас давно не обновлялась форма загрузки аватаров.'});
 return m;
}
export function reportMail(C,S,i){
 const m=mails(C)[i];if(!m||S.result)return;S.clock+=5;
 if(m.phish){if(!addEv(C,S,'entry'))S.flash='Это письмо уже в деле.'}else{S.wrong++;S.flash='Это письмо не является точкой входа (−3 балла).'}
}

/* ---------- OSINT ---------- */
const clean=q=>String(q).trim().toLowerCase().replace(/^hxxps?:\/\/|^https?:\/\//,'').split('/')[0];
const isC2=(C,q)=>q===C.p.bad||q===C.c2||q.endsWith('.t.'+C.p.bad);
export function intelText(C,query){
 const q=clean(query),p=C.p;
 if(isC2(C,q))return `Объект: ${q}\nВердикт: ВРЕДОНОСНЫЙ (41/70 движков)\nРегистрация домена ${p.bad}: 6 дней назад, регистратор учебный, владелец скрыт\nA-запись: ${C.c2}\nТеги: c2, loader`;
 if(q===C.c2b||q===C.bad2)return `Объект: ${q}\nВердикт: ВРЕДОНОСНЫЙ. Резервный сервер управления той же группы.`;
 if(q===C.atk||q===C.atk2)return `Объект: ${q}\nРепутация: плохая. Отмечен за перебор паролей и сканирование. Арендованный VPS.`;
 if(p.exfil==='cloud'&&q===C.cloud)return `Объект: ${q}\nПубличный файлообменник. Не вредоносен сам по себе, но не входит в список разрешённых в ${p.company}.`;
 if(q===fakeSha(C.drop))return `SHA-256: ${q}\nВердикт: ВРЕДОНОСНЫЙ (53/70). Семейство: учебный загрузчик TrainLoader.\nСвязь: ${p.bad}`;
 if(q===p.domain||q.endsWith('.'+p.domain))return `Объект: ${q}\nЗарегистрирован 9 лет назад, владелец: ${p.company}. Нареканий нет.`;
 return `Объект: ${q}\nВредоносных записей не найдено.`;
}
export function lookup(C,S,q){if(isC2(C,clean(q)))addEv(C,S,'intel')}
export function parseUrl(url){const i=url.indexOf('?q=');if(i<0)return [url,''];let q=url.slice(i+3);try{q=decodeURIComponent(q)}catch{}return [url.slice(0,i),q]}
export function visit(C,S,url){
 const [host,q]=parseUrl(url);S.clock+=1;
 if(q&&(host==='intel.example'||host==='whois.example'))lookup(C,S,q);
 if(host===C.p.bad)addEv(C,S,'intel');
}

/* ---------- терминал ---------- */
export const CMDS=['help','ls','cd','pwd','cat','grep','strings','sha256sum','base64','whois','nslookup','ps','netstat','autoruns','crontab','systemctl','memdump','ssh','exit','hint','clear','history'];
export const fsys=(C,S)=>S.term.host===C.srv?{...C.files,...C.serverFiles}:C.files;
function resolvePath(S,a){if(!a)return S.term.cwd;const p=a.startsWith('/')?a:S.term.cwd+'/'+a;const o=[];for(const x of p.split('/')){if(!x||x==='.')continue;x==='..'?o.pop():o.push(x)}return '/'+o.join('/')}
function findFile(C,S,a){if(!a)return;const f=fsys(C,S),p=resolvePath(S,a);if(Object.hasOwn(f,p))return p;return Object.keys(f).find(k=>k.endsWith('/'+a))}
function memdump(C,S){
 if(S.term.host!=='analyst')return 'memdump: выполняется для заражённого хоста из консоли аналитика (exit)';
 if(S.dec.d1==='poweroff')return `memdump: ${C.ws} выключен, содержимое памяти утрачено`;
 if(!has(S,'exec'))return 'memdump: сначала подтвердите, что на хосте выполнялся чужой код';
 addEv(C,S,'mem');addEv(C,S,'cred');
 return `Снимок памяти ${C.ws} получен.\n[!] Инжектированный код в процессе ${C.dropName}\n[!] Строка соединения: ${C.c2}:443\n[!] ${C.win?'Открыт дескриптор на lsass.exe':'В памяти пароль пользователя '+C.svc}`;
}
function exec1(C,S,line){
 const [cmd,...a]=line.trim().split(/\s+/),f=fsys(C,S),p=C.p,onSrv=S.term.host===C.srv;
 switch(cmd){
  case 'help':return `ls [путь], cd, pwd, cat ФАЙЛ, grep ШАБЛОН ФАЙЛ   файлы\nstrings ФАЙЛ, sha256sum ФАЙЛ, base64 -d ФАЙЛ|СТРОКА   анализ\nps, netstat, ${C.win?'autoruns':'crontab -l, systemctl'}, memdump          хост ${C.ws}\nwhois / nslookup ДОМЕН|IP                          OSINT\nssh ${C.srv}, exit                              сервер\nhint, history, clear. Работают конвейер «| grep» и Tab.`;
  case 'pwd':return S.term.cwd;
  case 'ls':{const d=resolvePath(S,a.find(x=>!x.startsWith('-'))),set=new Set(),pre=d==='/'?'/':d+'/';for(const k of Object.keys(f))if(k.startsWith(pre)){const rest=k.slice(pre.length);set.add(rest.includes('/')?rest.split('/')[0]+'/':rest)}return set.size?[...set].join('\n'):Object.hasOwn(f,d)?d:`ls: нет такого каталога: ${d}`}
  case 'cd':{const d=resolvePath(S,a[0]||'/home/analyst');if(d==='/'||Object.keys(f).some(k=>k.startsWith(d+'/'))){S.term.cwd=d;return ''}return `cd: нет такого каталога: ${d}`}
  case 'cat':case 'strings':case 'sha256sum':{const k=findFile(C,S,a[0]);if(!k)return `${cmd}: файл не найден. Проверьте ls`;
   if(cmd==='cat')return f[k];
   if(cmd==='sha256sum')return fakeSha(k.endsWith('/'+C.dropName)?C.drop:k)+'  '+k;
   if(k===C.home+'/'+C.dropName)addEv(C,S,'persist');if(k===C.sh+'/'+C.archName)addEv(C,S,'collect');return C.strings[k]||f[k]}
  case 'grep':{const k=findFile(C,S,a.at(-1));if(a.length<2||!k)return 'использование: grep ШАБЛОН ФАЙЛ';const q=a.slice(0,-1).join(' ').replace(/^["']|["']$/g,'').toLowerCase();return f[k].split('\n').filter(l=>l.toLowerCase().includes(q)).join('\n')}
  case 'base64':{if(a[0]!=='-d'&&a[0]!=='--decode')return 'использование: base64 -d ФАЙЛ|СТРОКА';const k=findFile(C,S,a[1]);const src=k?f[k]:a[1]||'';try{const out=new TextDecoder().decode(Uint8Array.from(atob(src.trim()),c=>c.charCodeAt(0)));if(out===C.payload)addEv(C,S,'exec');return out}catch{return 'base64: неверные входные данные'}}
  case 'whois':case 'nslookup':if(!a[0])return `использование: ${cmd} ДОМЕН|IP`;lookup(C,S,a[0]);return intelText(C,a[0]);
  case 'ps':return onSrv?'PID  ПРОЦЕСС\n4    system\n812  monitoring-agent':S.dec.d1==='poweroff'?`${C.ws} выключен`:C.win?`PID   ПРОЦЕСС        ПУТЬ\n612   lsass.exe      C:\\Windows\\System32\n2210  chrome.exe     C:\\Program Files\\Google\n4471  ${C.dropName.padEnd(14)} ${C.drop}\n4480  powershell.exe (скрытое окно)`:`PID   USER      CMD\n1     root      /sbin/init\n744   www-data  php-fpm: pool www\n3120  www-data  ${C.drop}`;
  case 'netstat':return S.dec.d1==='poweroff'&&!onSrv?`${C.ws} выключен`:onSrv?'ESTABLISHED 10.10.0.5:5432 ← 10.10.0.2':S.dec.d1==='isolate'?'Хост изолирован: внешних соединений нет (последнее: '+C.c2+':443, закрыто)':`ESTABLISHED ${C.ws}:50122 → ${C.c2}:443 (${C.dropName})\nESTABLISHED ${C.ws}:50001 → 10.10.0.5:445`;
  case 'autoruns':if(!C.win)return 'autoruns: это Linux-хост, смотрите crontab -l и systemctl';return `ИМЯ                  ТИП       ПУТЬ\nSecurityHealth       Run       C:\\Windows\\System32\\SecurityHealthSystray.exe\nGoogleUpdate         Task      ${C.home}/chrome_update.exe (подпись Google)\n${{runkey:'OneDriveSync         Run       ',task:'WindowsUpdateCheck   Task      ',service:'HelpSvc              Service   '}[p.persist]}${C.drop}\n\nКопии подозрительных файлов: ${C.home}`;
  case 'crontab':if(C.win)return 'crontab: на Windows-хосте используйте autoruns';return p.persist==='cron'?`17 * * * * root /usr/sbin/logrotate\n*/10 * * * * www-data ${C.drop}`:'17 * * * * root /usr/sbin/logrotate';
  case 'systemctl':if(C.win)return 'systemctl: на Windows-хосте используйте autoruns';return 'nginx.service       active\nphp-fpm.service     active'+(p.persist==='systemd'?`\nnetd.service        active  ExecStart=${C.drop}`:'');
  case 'memdump':return memdump(C,S);
  case 'ssh':if(a[0]!==C.srv)return `ssh: доступные узлы: ${C.srv}`;if(!has(S,'cred'))return 'ssh: доступ к серверу откроется, когда вы докажете кражу учётных данных';if(S.dec.d3==='reimage')return `ssh: ${C.srv} переустановлен, артефактов на нём больше нет`;S.term.host=C.srv;S.term.cwd=C.sh;return `Подключено к ${C.srv} (только чтение). Каталог: ${C.sh}`;
  case 'exit':if(S.term.host==='analyst')return 'Вы уже в консоли аналитика';S.term.host='analyst';S.term.cwd='/home/analyst';return 'Соединение закрыто';
  case 'hint':return hint(C,S);
  case 'history':return S.term.hist.join('\n');
  default:return `${cmd}: команда не найдена. help — список команд`;
 }
}
export function run(C,S,line){
 if(!line.trim()||S.result)return;S.term.lines.push(['c',`${S.term.host}:${S.term.cwd}$ ${line}`]);S.term.hist.push(line);
 if(line.trim()==='clear'){S.term.lines=[];return}
 const [head,...pipes]=line.split('|');let out=exec1(C,S,head);
 for(const x of pipes){const m=x.trim().match(/^grep\s+(?:-i\s+)?(.+)$/);if(!m){out='поддерживается только конвейер | grep';break}const q=m[1].replace(/^["']|["']$/g,'').toLowerCase();out=out.split('\n').filter(l=>l.toLowerCase().includes(q)).join('\n')}
 if(out)S.term.lines.push(['o',out]);S.term.lines=S.term.lines.slice(-120);S.clock+=2;
}
export function complete(C,S,value){
 const parts=value.split(' '),last=parts.pop();if(!last)return null;
 const pool=parts.length?Object.keys(fsys(C,S)).map(k=>last.startsWith('/')?k:k.startsWith(S.term.cwd+'/')?k.slice(S.term.cwd.length+1):k.split('/').pop()):CMDS;
 const m=pool.filter(x=>x.startsWith(last));if(!m.length)return null;
 let c=m[0];for(const x of m)while(!x.startsWith(c))c=c.slice(0,-1);return [...parts,c].join(' ');
}

export function hint(C,S){
 const k=core(C).find(k=>!has(S,k));if(!k)return 'Все ключевые улики собраны. Откройте «Вердикт».';
 const done=S.hintLvl[k]||0,l=Math.min(done,2);if(done<3){S.hints++;S.hintLvl[k]=done+1}
 return `Подсказка ${l+1}/3: ${C.ev[k].hints[l]}`;
}
export function decide(C,S,k,id){
 if(S.queue[0]!==k)return;const o=option(k,id);if(!o)return;
 S.dec[k]=id;S.queue.shift();S.clock+=10;S.story.push([S.clock,`Решение: ${o.name}. ${o.out}`]);
 if(k==='d3'&&id==='reimage'&&S.term.host===C.srv){S.term.host='analyst';S.term.cwd='/home/analyst'}
 S.overlay=o.out;
}

/* ---------- вердикт и отчёт ---------- */
export function fields(C){return [
 {id:'vector',label:'Начальный вектор',opts:Object.entries(VECTORS).map(([k,v])=>[k,v.name]).concat([['usb','Заражённая флешка'],['insider','Действия инсайдера']])},
 {id:'host',label:'Первый скомпрометированный узел',opts:[C.ws,C.srv,'SRV-BACKUP','WS-REG-01','mail-gw'].map(x=>[x,x])},
 {id:'account',label:'Учётная запись для перемещения',opts:[C.svc,'svc_monitor','d.orlov',C.p.login,'administrator'].map(x=>[x,x])},
 {id:'target',label:'Откуда забрали данные',opts:[C.srv,C.ws,'SRV-BACKUP','mail-gw'].map(x=>[x,x])},
 {id:'channel',label:'Канал утечки',opts:Object.entries(EXFIL).map(([k,v])=>[k,v.name]).concat([['backup','Через плановое резервное копирование']])},
 {id:'c2',label:'Домен атакующего (впишите)'}].map(f=>({...f,opts:f.opts?.filter((o,i,a)=>a.findIndex(z=>z[0]===o[0])===i).sort((a,b)=>a[1].localeCompare(b[1])),show(x){return this.opts?(this.opts.find(o=>o[0]===x)?.[1]||'не указано'):(x||'не указано')}}));}
export const isReal=(C,S,t)=>C.techniques.includes(t)||(t==='T1008'&&has(S,'fallback'));
export function judge(C,S){
 if(S.result)return;
 const v=S.verdict,A=C.answers,norm=x=>String(x||'').trim().toLowerCase().replace(/^hxxps?:\/\//,'').replace(/\[\.\]/g,'.').replace(/\/.*$/,'');
 const q={vector:v.vector===A.vector,host:v.host===A.host,account:v.account===A.account,c2:norm(v.c2)===A.c2,channel:v.channel===A.channel,target:v.target===A.target};
 const evN=core(C).filter(k=>has(S,k)).length,sel=v.tech,hit=sel.filter(t=>isReal(C,S,t)).length,fp=sel.length-hit;
 const parts={ev:Math.round(40*evN/core(C).length),ans:5*Object.values(q).filter(Boolean).length,mitre:Math.max(0,Math.round(20*Math.min(hit,C.techniques.length)/C.techniques.length)-4*fp),dec:Math.round(Object.entries(S.dec).reduce((a,[k,x])=>a+option(k,x).score,0)/3),bonus:3*Object.keys(S.found).filter(k=>C.ev[k].bonus).length,pen:-(3*S.wrong+2*S.hints)};
 const score=Math.max(0,Math.min(100,Object.values(parts).reduce((a,b)=>a+b,0)));
 const solved=q.vector&&q.account&&q.c2&&evN>=6,contained=damage(S)<=35&&Object.keys(S.dec).length===3;
 const ending=solved&&contained?['Атака остановлена','Вы восстановили цепочку и перекрыли доступ. Утром руководство получает отчёт, а не письмо с требованием выкупа.']:solved?['Раскрыто, но поздно','Картина ясна, но часть данных успела уйти. Компания уведомляет пострадавших.']:contained?['Сдержано без ответов','Атаку остановили, однако причина не доказана. Тем же путём могут вернуться.']:['Дело провалено','Выводы не подтверждены, атакующий сохранил доступ. Через неделю инцидент повторился.'];
 S.result={q,parts,score,ending,damage:damage(S)};S.queue=[];S.overlay=null;S.flash='';S.bubble=ending[0]+'. Разберите отчёт: там видно, что пропущено.';
}
export function reportText(C,S){
 const r=S.result,v=S.verdict,p=C.p,F=fields(C);
 return [`# Отчёт о расследовании: ${p.title}`,`Организация: ${p.company}`,`Исход: ${r.ending[0]}. Оценка: ${r.score}/100. Ущерб: ${r.damage}%`,'','## Вердикт аналитика',...F.map(f=>`- ${f.label}: ${f.show(v[f.id])} — ${r.q[f.id]?'верно':'неверно, правильно: '+f.show(C.answers[f.id])}`),'','## Цепочка атаки',...Object.entries(C.ev).filter(([k,e])=>!e.bonus||has(S,k)).map(([k,e])=>`- [${has(S,k)?'x':' '}] ${e.t||'IOC'} ${e.title}: ${e.text}`),'','## Принятые решения',...Object.entries(S.dec).map(([k,x])=>`- ${DECISIONS[k].title}: ${option(k,x).name}`),'','## Рекомендации',...C.techniques.map(t=>`- ${t} ${TECH[t][1]}: ${TECH[t][2]}`),'','## Индикаторы компрометации',`- ${p.bad.replace('.','[.]')}`,`- ${C.c2}`,`- SHA-256 ${fakeSha(C.drop)} (${C.dropName})`].join('\n');
}

/* ---------- редьюсер для React ---------- */
const H={
 flag:(C,S,a)=>flag(C,S,a.sid,a.rid),reportMail:(C,S,a)=>reportMail(C,S,a.i),run:(C,S,a)=>run(C,S,a.line),visit:(C,S,a)=>visit(C,S,a.url),
 decide:(C,S,a)=>decide(C,S,a.k,a.id),closeOverlay:(C,S)=>{S.overlay=null},hint:(C,S)=>{if(!S.result)S.bubble=hint(C,S)},
 bubble:(C,S,a)=>{S.bubble=a.text},clearFlash:(C,S)=>{S.flash=''},
 answer:(C,S,a)=>{if(!S.result)S.verdict[a.id]=a.value},
 tech:(C,S,a)=>{if(S.result)return;const t=new Set(S.verdict.tech);a.on?t.add(a.t):t.delete(a.t);S.verdict.tech=[...t]},
 submit:(C,S)=>judge(C,S)};
export function reducer(S,a){
 if(a.type==='start')return newState(a.p);
 if(a.type==='load')return a.state;
 if(a.type==='quit')return null;
 if(!S||!H[a.type])return S;
 const n=structuredClone(S);H[a.type](buildScenario(n.p),n,a);return n;
}
