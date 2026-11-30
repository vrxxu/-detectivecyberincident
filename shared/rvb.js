export const ROUNDS=[
 {n:'Проникновение',red:[['Фишинг с вложением',2,'T1566.001'],['Эксплуатация веб-приложения',3,'T1190'],['Подбор пароля к RDP',2,'T1110.001']],blue:['Фильтр почты и песочница','WAF и срочные патчи','MFA и блокировка перебора']},
 {n:'Выполнение',red:[['Скрипт PowerShell',2,'T1059.001'],['Вредоносный документ',2,'T1204.002'],['Unix-shell через веб',3,'T1059.004']],blue:['Журналирование PowerShell','Запрет макросов','Запрет shell для веб-службы']},
 {n:'Закрепление',red:[['Ключ автозапуска',2,'T1547.001'],['Задача планировщика',2,'T1053.005'],['Новая служба',3,'T1543.003']],blue:['Контроль реестра','Аудит задач (4698)','Аудит служб (7045)']},
 {n:'Учётные данные',red:[['Память LSASS',3,'T1003.001'],['Пароли в файлах',2,'T1552.001'],['Кейлоггер',2,'T1056.001']],blue:['Защита LSA и Credential Guard','Поиск секретов в файлах','Контроль драйверов и хуков']},
 {n:'Перемещение и сбор',red:[['RDP на сервер',3,'T1021.001'],['SSH на сервер',2,'T1021.004'],['Сбор почты',2,'T1114']],blue:['Сегментация и запрет RDP','SSH только по ключам','Аудит почтовых ящиков']},
 {n:'Вынос данных',red:[['По каналу C2',3,'T1041'],['В облако',3,'T1567.002'],['Через DNS',4,'T1048.003']],blue:['Анализ объёма трафика','Белый список облаков','DNS-аналитика']}];

export const validPick=(x,side)=>!!x&&Array.isArray(x.c)&&typeof x.s==='boolean'&&x.c.length===(side==='blue'&&x.s?2:1)&&new Set(x.c).size===x.c.length&&x.c.every(n=>Number.isInteger(n)&&n>=0&&n<3);
export const resolved=g=>Math.min(g.red.length,g.blue.length,ROUNDS.length);
export function outcome(g,i){const r=g.red[i],b=g.blue[i],t=ROUNDS[i].red[r.c[0]],caught=b.c.includes(r.c[0]);return {t,caught,red:caught?0:t[1]*(r.s?2:1),blue:caught?t[1]:0}}
export function botPick(g,side,rand=Math.random){
 const i=g[side].length,used=g[side].some(x=>x.s),s=!used&&rand()<(i>=3?.4:.1);
 const w=ROUNDS[i].red.map(x=>x[1]);const one=()=>{let r=rand()*w.reduce((a,b)=>a+b);return Math.max(0,w.findIndex(v=>(r-=v)<0))};
 const a=one();if(side==='blue'&&s){let b=one();while(b===a)b=(b+1)%3;return {c:[a,b],s}}return {c:[a],s};
}
