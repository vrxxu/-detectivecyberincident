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
 {id:'sur',name:'Сургут',type:'город · база',x:63,y:35,hub:true},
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
// Основная сеть: короткие понятные связи без лишних зигзагов.
// Каждая дорога идёт напрямую между узлами; городские улицы формируют въезды.
export const ROADS=[
 ['sur','bar',[]],['sur','sol',[]],['sur','bya',[],'bridge'],['sur','fed',[],'bridge'],
 ['fed','lya',[[40,42]]],['lya','niz',[[20,27]]],['bar','syt',[],'bridge'],['syt','lym',[]],
 ['sol','ult',[]],['sur','rus',[]],['rus','say',[]],['say','bya',[]],
 ['bya','ugu',[[82,56]]],['bya','lok',[[67,57]]],['lok','kay',[[51,62]]],['fed','kay',[]],['rus','tun',[[94,40]]],
 // Дополнительные короткие связи убирают необходимость делать большой крюк через соседние посёлки.
 ['sur','lya',[[48,29]]],['bar','sol',[[64,20]]]];

// граница суши и русло Оби (с юго-востока на северо-запад мимо Сургута)
export const LAND=[[2,8],[22,1],[48,0],[74,3],[96,11],[100,34],[97,62],[72,70],[40,68],[12,64],[0,40]];
export const RIVER=[[101,62],[90,56],[78,50],[67,44],[60,38],[56,31],[51,24],[45,16],[39,8],[33,-2]];

// Сближаем населённые пункты примерно на треть, сохраняя их взаимное расположение и дорожные связи.
// Городские кварталы остаются прежнего размера, а поездки между ними становятся заметно короче.
const MAP_EXPANSION=2.3, expandPoint=([x,y])=>[63+(x-63)*MAP_EXPANSION,35+(y-35)*MAP_EXPANSION];
for(const s of SETTLEMENTS){s.x=63+(s.x-63)*MAP_EXPANSION;s.y=35+(s.y-35)*MAP_EXPANSION;}
for(const r of ROADS)r[2]=r[2].map(expandPoint);
for(let i=0;i<LAND.length;i++){const [x,y]=LAND[i];LAND[i]=[63+(x-63)*3.2,35+(y-35)*3.2];}
for(let i=0;i<RIVER.length;i++)RIVER[i]=expandPoint(RIVER[i]);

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
export const CAR_PX=360;      // скорость на дороге, единиц экрана в секунду
export const OFFROAD=.34;      // во сколько раз медленнее по бездорожью
export const NEAR_R=11.5;      // на таком расстоянии от центра машина «въехала» в посёлок

export function distSeg(px,py,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy||1;let t=((px-a[0])*dx+(py-a[1])*dy)/l;t=Math.max(0,Math.min(1,t));return Math.hypot(px-(a[0]+t*dx),py-(a[1]+t*dy))}
export const inLand=(x,y)=>{let c=false;for(let i=0,j=LAND.length-1;i<LAND.length;j=i++){const[a,b]=LAND[i],[e,f]=LAND[j];if((b>y)!==(f>y)&&x<(e-a)*(y-b)/(f-b)+a)c=!c}return c};
const segsOf=pts=>pts.slice(1).map((p,i)=>[pts[i],p]);
export const ROAD_SEGS=ROADS.flatMap(([a,b,w])=>segsOf([at(a),...w,at(b)]));
export const townRadius=s=>1.55*(s.hub?22:(s.pop>10000?18:14));
export const townStreetOffsets=s=>(s.hub?[-16,-8,0,8,16]:(s.pop>10000?[-14,-7,0,7,14]:[-12,0,12])).map(v=>v*1.35);
export const townPlotOffsets=s=>(s.hub?[-12,-4,4,12]:(s.pop>10000?[-10,-3,3,10]:[-8,8])).map(v=>v*1.35);
export const TOWN_ROAD_SEGS=SETTLEMENTS.flatMap(s=>{
 const radius=townRadius(s),offsets=townStreetOffsets(s);
 return offsets.flatMap(o=>[
  [[s.x-radius,s.y+o],[s.x+radius,s.y+o]],
  [[s.x+o,s.y-radius],[s.x+o,s.y+radius]]
 ]);
});
export const RIVER_SEGS=segsOf(RIVER);
const nearest=(x,y,segs)=>{let m=Infinity;for(const s of segs){const d=distSeg(x,y,s[0],s[1]);if(d<m)m=d}return m};
export const onRoad=(x,y)=>nearest(x,y,ROAD_SEGS)<4.6||nearest(x,y,TOWN_ROAD_SEGS)<2.8;
// Collision layout mirrors the low-poly houses and trees rendered by Map3D.
export const HOUSE_COLLIDERS=[];
// Keep physics in lockstep with the visible city blocks in Map3D.
const townPlots=s=>{
 const plots=[];
 for(const oy of townPlotOffsets(s))for(const ox of townPlotOffsets(s)){
  if(Math.hypot(ox,oy)<11.6)continue;
  const x=s.x+ox,y=s.y+oy;
  if(ROAD_SEGS.some(seg=>distSeg(x,y,seg[0],seg[1])<3.2)||TOWN_ROAD_SEGS.some(seg=>distSeg(x,y,seg[0],seg[1])<3.4))continue;
  plots.push([x,y]);
 }
 return plots;
};
export const facilityPosition=s=>{
 const candidates=townPlotOffsets(s).flatMap(oy=>townPlotOffsets(s).map(ox=>[s.x+ox,s.y+oy])).filter(([x,y])=>Math.hypot(x-s.x,y-s.y)>11.6);
 return candidates.filter(p=>!TOWN_ROAD_SEGS.some(seg=>distSeg(p[0],p[1],seg[0],seg[1])<3.6)).sort((a,b)=>{const clearance=p=>Math.min(...ROAD_SEGS.map(seg=>distSeg(p[0],p[1],seg[0],seg[1])));return clearance(b)-clearance(a)})[0]||[s.x,s.y];
};
const plotsFor=s=>townPlots(s).filter(([x,y])=>!s.kind||Math.hypot(x-facilityPosition(s)[0],y-facilityPosition(s)[1])>.1);
export const townBuildingCount=s=>plotsFor(s).length;
export const buildingPosition=(s,i)=>plotsFor(s)[i]||[s.x,s.y];
for(const s of SETTLEMENTS){for(let i=0;i<townBuildingCount(s);i++){const [hx,hy]=buildingPosition(s,i);HOUSE_COLLIDERS.push([hx,hy,1.28]);}}
export const FACILITY_COLLIDERS=SETTLEMENTS.filter(s=>s.kind).map(s=>[...facilityPosition(s),2.8]);
let treeSeed=20261208;const treeRandom=()=>{treeSeed=(treeSeed*1664525+1013904223)>>>0;return treeSeed/4294967296;};
export const TREE_COLLIDERS=[];
// Park trees are solid too; these exact coordinates are also used by Map3D.
for(const s of SETTLEMENTS){if(!s.kind||s.hub){const radius=townRadius(s);for(let i=0;i<4;i++){const x=s.x-radius*.62+(i%2?0.9:-0.9),y=s.y-radius*.55+(i<2?-0.9:0.9);if(TOWN_ROAD_SEGS.some(seg=>distSeg(x,y,seg[0],seg[1])<3.2)||ROAD_SEGS.some(seg=>distSeg(x,y,seg[0],seg[1])<4.2))continue;TREE_COLLIDERS.push([x,y,.78]);}}}
for(let i=0;i<1800&&TREE_COLLIDERS.length<360;i++){const x=(treeRandom()-.08)*210,y=(treeRandom()-.08)*150;if(!inLand(x,y))continue;if(SETTLEMENTS.some(s=>Math.hypot(s.x-x,s.y-y)<(s.hub?townRadius(s)+8:townRadius(s)+7)))continue;if(ROAD_SEGS.some(s=>distSeg(x,y,s[0],s[1])<3.8)||TOWN_ROAD_SEGS.some(s=>distSeg(x,y,s[0],s[1])<3.8))continue;if(Math.hypot(x-56*MAP_EXPANSION,y-36*MAP_EXPANSION)<12)continue;TREE_COLLIDERS.push([x,y,1.12]);treeRandom();}
export const hitsObstacle=(x,y)=>HOUSE_COLLIDERS.some(([cx,cy,r])=>Math.hypot(x-cx,y-cy)<r+.82)||FACILITY_COLLIDERS.some(([cx,cy,r])=>Math.hypot(x-cx,y-cy)<r+.9)||TREE_COLLIDERS.some(([cx,cy,r])=>Math.hypot(x-cx,y-cy)<r+.82);
// River, map edge, houses and trees stop the vehicle; collision response slides along edges.
export const inWater=(x,y)=>nearest(x,y,RIVER_SEGS)<2.7&&!onRoad(x,y);
export const canDrive=(x,y)=>inLand(x,y)&&!inWater(x,y)&&!hitsObstacle(x,y);

// Один шаг машины. dir — направление на экране ([0,-1] — вверх, как W), dt — секунды.
// Возвращает новую точку, пройденный путь d (в клетках карты) и сдвиг dx,dy для поворота машины.
export function driveStep(pos,dir,dt){
 let[sx,sy]=dir;const n=Math.hypot(sx,sy);
 if(!n||dt<=0)return{x:pos.x,y:pos.y,d:0,dx:0,dy:0};
 sx/=n;sy/=n;
 const k=(onRoad(pos.x,pos.y)?1:OFFROAD)*CAR_PX*dt;
 const dx=(sx/ISO_W+sy/ISO_H)/2*k,dy=(sy/ISO_H-sx/ISO_W)/2*k;
 // Substep movement prevents tunnelling through thin obstacles at high speed.
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.22)),stepX=dx/steps,stepY=dy/steps;
 let x=pos.x,y=pos.y,movedX=0,movedY=0;
 for(let i=0;i<steps;i++){
  if(canDrive(x+stepX,y+stepY)){x+=stepX;y+=stepY;movedX+=stepX;movedY+=stepY;continue;}
  // Wall sliding: keep the unobstructed axis, but never cross the collider.
  if(canDrive(x+stepX,y)){x+=stepX;movedX+=stepX;}
  else if(canDrive(x,y+stepY)){y+=stepY;movedY+=stepY;}
  break;
 }
 return{x,y,d:Math.hypot(movedX,movedY),dx:movedX,dy:movedY};
}
// ближайший посёлок и посёлок, в который машина въехала (или null)
export function locate(x,y){
 let best=SETTLEMENTS[0],bd=Infinity;
 for(const s of SETTLEMENTS){const d=Math.hypot(s.x-x,s.y-y);if(d<bd){bd=d;best=s}}
 return{nearest:best.id,near:bd<NEAR_R?best.id:null};
}
