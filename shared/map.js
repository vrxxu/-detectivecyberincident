// Схематичная карта Сургутского района: посёлки, дороги, река и дела, привязанные к посёлкам.
// Координаты условные (сетка 100×70), расстояния между соседними посёлками приближены к реальным по порядку величины.
import {CASES} from './scenario.js';

const byKey=k=>CASES.find(c=>c.key===k);

// организации и люди в делах вымышленные, домены .example
const NEW_CASES=[
 {key:'barsovo',title:'Холодные батареи',level:'Новичок',vector:'phish',persist:'task',exfil:'cloud',company:'Теплосети «Барсово-Тепло»',domain:'barsovo-teplo.example',bad:'teplo-docs.example',victim:'Марина Ершова',login:'m.ershova',role:'диспетчер',data:'графики подачи тепла и схемы котельных',
  brief:'Мороз за тридцать. Диспетчерская замечает, что настройки на пульте трогает кто-то посторонний, а вчера диспетчеру пришло «письмо из администрации». Выясните, как атакующий попал в сеть теплосети.',
  subject:'Срочно: график плановых отключений',body:'Марина Андреевна, добрый день!\n\nНаправляем уточнённый график плановых отключений. Просим подтвердить до конца смены, документ во вложении. Если файл открывается пустым, нажмите «Включить редактирование».\n\nС уважением, отдел координации'},
 {key:'byaryar',title:'Мутная вода',level:'Аналитик',vector:'web',persist:'systemd',exfil:'https',company:'Водоканал «Белоярские воды»',domain:'bvody.example',bad:'cdn-bvody-stat.example',victim:'Кирилл Ионов',login:'k.ionov',role:'инженер',data:'показания датчиков и данные абонентов',
  brief:'Личный кабинет абонентов водоканала начал отдавать лишние данные, а на сервере появился неизвестный процесс. Найдите точку входа и выясните, что успели забрать.'},
 {key:'lokosovo',title:'Ночной улов',level:'Аналитик',vector:'rdp',persist:'service',exfil:'https',company:'Агрокомплекс «Обь-Агро»',domain:'obagro.example',bad:'agro-update.example',victim:'Павел Кузьмин',login:'p.kuzmin',role:'бухгалтер',data:'договоры поставок и расчётные счета',
  brief:'В понедельник бухгалтер видит в журнале входа чужие сессии. Сервер хозяйства открыт наружу по RDP. Восстановите ход атаки и закройте дыру.'},
 {key:'sortym',title:'Сорванная смена',level:'Эксперт',vector:'web',persist:'systemd',exfil:'cloud',company:'ООО «Сортым-Сервис»',domain:'sortym-servis.example',bad:'telemetry-sync.example',victim:'Егор Вахитов',login:'e.vahitov',role:'инженер АСУ ТП',data:'схемы АСУ ТП и журналы телеметрии',
  brief:'Диспетчерская нефтесервисной компании видит скачки в телеметрии, которых нет на скважинах. Веб-панель мониторинга смотрит в интернет, начните с неё. Всё вымышлено, реальных систем здесь нет.'},
 {key:'ugut',title:'Тихая линия',level:'Эксперт',vector:'rdp',persist:'task',exfil:'dns',company:'Оператор связи «Югра-Линк»',domain:'ugralink.example',bad:'dns-relay-sync.example',victim:'Светлана Рахимова',login:'s.rahimova',role:'инженер связи',data:'абонентская база и схемы линий',
  brief:'Связь в селе то пропадает, то возвращается, а DNS-сервер оператора шлёт странные запросы. На узле выставлен RDP. Найдите, кто и как проник.'}];

export const MAP_CASES={night:byKey('night'),door:byKey('door'),portal:byKey('portal'),...Object.fromEntries(NEW_CASES.map(c=>[c.key,c]))};
export const MAP_KEYS=Object.keys(MAP_CASES);
export const LEVEL_NEED={'Новичок':0,'Аналитик':1,'Эксперт':3};

// население по справочнику, округлённо; kind — что за объект на месте дела
export const SETTLEMENTS=[
 {id:'sur',name:'Администрация',type:'город · база',x:63,y:35,hub:true},
 {id:'sol',name:'Солнечный',type:'посёлок',pop:10100,x:75,y:24,mission:'night',kind:'office',obj:'офис с бухгалтерией'},
 {id:'bar',name:'Барсово',type:'пгт',pop:5950,x:53,y:21,mission:'barsovo',kind:'boiler',obj:'котельная и диспетчерская теплосети'},
 {id:'bya',name:'Белый Яр',type:'пгт',pop:17900,x:72,y:50,mission:'byaryar',kind:'water',obj:'водоканал'},
 {id:'fed',name:'Фёдоровский',type:'пгт',pop:23500,x:50,y:50,mission:'door',kind:'hospital',obj:'клиника'},
 {id:'lya',name:'Лянтор',type:'город',pop:41600,x:31,y:32,mission:'portal',kind:'shop',obj:'интернет-магазин'},
 {id:'lok',name:'Локосово',type:'село',pop:3410,x:60,y:60,mission:'lokosovo',kind:'farm',obj:'агрокомплекс'},
 {id:'niz',name:'Нижнесортымский',type:'посёлок',pop:10300,x:11,y:20,mission:'sortym',kind:'derrick',obj:'нефтесервисная компания'},
 {id:'ugu',name:'Угут',type:'село',pop:2140,x:91,y:60,mission:'ugut',kind:'mast',obj:'оператор связи'},
 {id:'syt',name:'Сытомино',type:'село',pop:1100,x:39,y:11},
 {id:'lym',name:'Лямина',type:'деревня',pop:750,x:62,y:5},
 {id:'ult',name:'Ульт-Ягун',type:'посёлок',pop:2060,x:86,y:11},
 {id:'rus',name:'Русскинская',type:'деревня',pop:1690,x:89,y:31},
 {id:'say',name:'Сайгатина',type:'деревня',pop:1200,x:83,y:42},
 {id:'kay',name:'Каюково',type:'деревня',pop:400,x:42,y:60},
 {id:'tun',name:'Тундрино',type:'село',pop:100,x:96,y:48}];

// дорога: откуда, куда, промежуточные точки
export const ROADS=[
 ['sur','bar',[[59,29]]],['sur','sol',[[69,30]]],['sur','bya',[[66,43]],'bridge'],['sur','fed',[[58,41],[54,45]],'bridge'],
 ['fed','lya',[[42,43],[36,38]]],['lya','niz',[[25,27],[17,23]]],['bar','syt',[[47,16]],'bridge'],['syt','lym',[[47,8],[54,6]]],
 ['sol','ult',[[80,17]]],['sur','rus',[[76,32],[83,31]]],['rus','say',[[87,37]]],['say','bya',[[78,46]]],
 ['bya','ugu',[[82,56]]],['bya','lok',[[66,56]]],['lok','kay',[[51,60]]],['fed','kay',[[46,55]]],['rus','tun',[[93,40]]]];

// граница суши и русло Оби (с юго-востока на северо-запад мимо Сургута)
export const LAND=[[2,8],[22,1],[48,0],[74,3],[96,11],[100,34],[97,62],[72,70],[40,68],[12,64],[0,40]];
export const RIVER=[[101,62],[90,56],[78,50],[67,44],[60,38],[56,31],[51,24],[45,16],[39,8],[33,-2]];

export const KM_PER_UNIT=4.6,KMH=70;
const adj=new Map();
for(const [a,b,w] of ROADS){
 if(!adj.has(a))adj.set(a,[]);if(!adj.has(b))adj.set(b,[]);
 adj.get(a).push({to:b,via:w});adj.get(b).push({to:a,via:[...w].reverse()});
}
const at=id=>{const s=SETTLEMENTS.find(s=>s.id===id);return[s.x,s.y]};
export function findRoute(from,to){
 if(from===to)return{ids:[from],pts:[at(from)],km:0};
 const prev=new Map([[from,null]]),q=[from];
 while(q.length){const u=q.shift();if(u===to)break;for(const e of adj.get(u)||[])if(!prev.has(e.to)){prev.set(e.to,{u,via:e.via});q.push(e.to)}}
 if(!prev.has(to))return null;
 const ids=[],legs=[];for(let n=to;n;){ids.unshift(n);const p=prev.get(n);if(!p)break;legs.unshift({from:p.u,via:p.via,to:n});n=p.u}
 const pts=[at(from)];for(const l of legs){for(const v of l.via)pts.push(v);pts.push(at(l.to))}
 let len=0;for(let i=1;i<pts.length;i++)len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
 return{ids,pts,km:Math.max(5,Math.round(len*KM_PER_UNIT/5)*5)};
}
export const plural=(n,f)=>{const a=Math.abs(n)%100,b=a%10;return a>10&&a<20?f[2]:b>1&&b<5?f[1]:b===1?f[0]:f[2]};


// Сквозная кампания: дела связаны одной группой, которая проверяет доступ
// к инфраструктуре района и постепенно расширяет операцию.
export const STORY_ORDER=['night','barsovo','door','byaryar','portal','lokosovo','sortym','ugut'];
export const MAP_STORY={
 night:{chapter:'Глава 1 · Первый след',arc:'Нить Севера',story:'В Сургуте зафиксирована первая утечка. В материалах бухгалтерии обнаруживается инфраструктура, которая не принадлежит компании.'},
 barsovo:{chapter:'Глава 2 · След ведёт на север',arc:'Нить Севера',story:'Тот же внешний узел всплывает в письмах теплосети. Атакующие проверяют, насколько легко попасть в критическую инфраструктуру.'},
 door:{chapter:'Глава 3 · Чужие ключи',arc:'Нить Севера',story:'После инцидента в Барсово появляются признаки использования украденных учётных данных. След ведёт к удалённому доступу клиники.'},
 byaryar:{chapter:'Глава 4 · Общий канал',arc:'Нить Севера',story:'Водоканал получает подозрительные запросы с адресов, уже встречавшихся в предыдущих расследованиях. Нужно выяснить, связаны ли инциденты.'},
 portal:{chapter:'Глава 5 · Узел управления',arc:'Нить Севера',story:'На веб-сервере обнаруживается новая точка входа. Улики позволяют связать отдельные атаки в единую инфраструктуру.'},
 lokosovo:{chapter:'Глава 6 · Расширение сети',arc:'Нить Севера',story:'Следующая цель — агрокомплекс. Похоже, атакующие ищут доступ к поставкам и расчётным системам района.'},
 sortym:{chapter:'Глава 7 · Промышленный контур',arc:'Нить Севера',story:'Аномалии добрались до нефтесервисной компании. Теперь под угрозой уже не только данные, но и рабочие процессы.'},
 ugut:{chapter:'Глава 8 · Последний узел',arc:'Нить Севера',story:'Финальный след ведёт к оператору связи. Соберите доказательства, установите общий источник атак и закройте кампанию.'}
};


// ===== свободная езда на WASD =====
// изометрия: размер клетки на экране, общий для отрисовки и движения
export const ISO_W=7.2,ISO_H=3.7;
export const CAR_PX=150;      // скорость на дороге, единиц экрана в секунду
export const OFFROAD=.6;      // во сколько раз медленнее по бездорожью
export const NEAR_R=4.2;      // на таком расстоянии от центра машина «въехала» в посёлок

export function distSeg(px,py,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy||1;let t=((px-a[0])*dx+(py-a[1])*dy)/l;t=Math.max(0,Math.min(1,t));return Math.hypot(px-(a[0]+t*dx),py-(a[1]+t*dy))}
export const inLand=(x,y)=>{let c=false;for(let i=0,j=LAND.length-1;i<LAND.length;j=i++){const[a,b]=LAND[i],[e,f]=LAND[j];if((b>y)!==(f>y)&&x<(e-a)*(y-b)/(f-b)+a)c=!c}return c};
const segsOf=pts=>pts.slice(1).map((p,i)=>[pts[i],p]);
export const ROAD_SEGS=ROADS.flatMap(([a,b,w])=>segsOf([at(a),...w,at(b)]));
export const RIVER_SEGS=segsOf(RIVER);
const nearest=(x,y,segs)=>{let m=Infinity;for(const s of segs){const d=distSeg(x,y,s[0],s[1]);if(d<m)m=d}return m};
export const onRoad=(x,y)=>nearest(x,y,ROAD_SEGS)<2.4;
// река непроходима, кроме мест, где через неё проложена дорога
export const inWater=(x,y)=>nearest(x,y,RIVER_SEGS)<2&&!onRoad(x,y);
export const canDrive=(x,y)=>inLand(x,y)&&!inWater(x,y);

// Один шаг машины. dir — направление на экране ([0,-1] — вверх, как W), dt — секунды.
// Возвращает новую точку, пройденный путь d (в клетках карты) и сдвиг dx,dy для поворота машины.
export function driveStep(pos,dir,dt){
 let[sx,sy]=dir;const n=Math.hypot(sx,sy);
 if(!n||dt<=0)return{x:pos.x,y:pos.y,d:0,dx:0,dy:0};
 sx/=n;sy/=n;
 const k=(onRoad(pos.x,pos.y)?1:OFFROAD)*CAR_PX*dt;
 const dx=(sx/ISO_W+sy/ISO_H)/2*k,dy=(sy/ISO_H-sx/ISO_W)/2*k;
 for(const[mx,my]of[[dx,dy],[dx,0],[0,dy]]){ // упёрлись в берег или край суши: скользим вдоль препятствия
  if(!mx&&!my)continue;
  const x=pos.x+mx,y=pos.y+my;
  if(canDrive(x,y))return{x,y,d:Math.hypot(mx,my),dx:mx,dy:my};
 }
 return{x:pos.x,y:pos.y,d:0,dx:0,dy:0};
}
// ближайший посёлок и посёлок, в который машина въехала (или null)
export function locate(x,y){
 let best=SETTLEMENTS[0],bd=Infinity;
 for(const s of SETTLEMENTS){const d=Math.hypot(s.x-x,s.y-y);if(d<bd){bd=d;best=s}}
 return{nearest:best.id,near:bd<NEAR_R?best.id:null};
}
