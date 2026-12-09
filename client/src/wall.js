// Скрытая «стена» из кода по теме игры. Видна только под курсором-лампой.
// Здесь нет адресов, учётных записей и доменов из дел, поэтому подсказок к решению она не даёт.
const F=[
 'T1566.001 Spearphishing Attachment','T1059.001 PowerShell','T1547.001 Registry Run Keys','T1053.005 Scheduled Task','T1543.003 Windows Service',
 'T1003.001 LSASS Memory','T1021.001 Remote Desktop Protocol','T1560.001 Archive via Utility','T1041 Exfiltration Over C2 Channel','T1190 Exploit Public-Facing Application',
 'T1110.001 Password Guessing','T1505.003 Web Shell','T1048.003 Exfiltration Over Unencrypted Protocol','T1567.002 Exfiltration to Cloud Storage','T1552.001 Credentials In Files',
 'TA0001 Initial Access','TA0002 Execution','TA0003 Persistence','TA0006 Credential Access','TA0008 Lateral Movement','TA0009 Collection','TA0010 Exfiltration',
 'EventID=4624 LogonType=10','EventID=4625 Status=0xC000006D','EventID=4698 TaskName=\\Update','EventID=7045 ServiceName=HelpSvc','EventID=4672 SeDebugPrivilege','EventID=4688 NewProcessName=cmd.exe',
 'Sysmon EID 1 ProcessCreate','Sysmon EID 3 NetworkConnect dport=443','Sysmon EID 10 TargetImage=lsass.exe GrantedAccess=0x1010','Sysmon EID 11 FileCreate',
 'powershell.exe -nop -w hidden -enc SQBFAFgAIAAoAE4AZQB3AC0ATwBiAGoAZQBjAHQ','base64 -d payload.txt | sh','whoami /all','net group "Domain Admins" /domain','schtasks /query /fo LIST /v',
 'netstat -ano | findstr ESTABLISHED','crontab -l -u www-data','systemctl list-units --type=service','sha256sum -c ioc.txt','strings -n 8 dropper.bin','grep -i "failed password" /var/log/auth.log','last -i | head','memdump --pid 4471',
 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run','C:\\Users\\Public\\Libraries\\','C:\\ProgramData\\Microsoft\\Crypto\\','/tmp/.X11-unix/.cache','/var/www/html/uploads/img_cache.php','/etc/cron.d/','~/.ssh/authorized_keys',
 'sha256:9f2c4e1a7b3d58e60c1fa4d27b95ce13c0aa8e77','md5:5d41402abc4b2a76b9719d911017c592','sha1:2fd4e1c67a2d28fced849ee1bb76e7391b93eb12',
 'SQBFAFgAIAAoAE4AZQB3AC0ATwBiAGoAZQBjAHQAIABOAGUAdAAuAFcAZQBiAEMAbABpAGUAbgB0ACkA','cG93ZXJzaGVsbCAtbm9wIC13IGhpZGRlbg==','Y3VybCAtcyBodHRwOi8vL3guc2ggfCBzaA==',
 '4d 5a 90 00 03 00 00 00 04 00 00 00 ff ff 00 00','7f 45 4c 46 02 01 01 00 00 00 00 00 00 00 00 00','00000040  0e 1f ba 0e 00 b4 09 cd 21 b8 01 4c cd 21 54 68',
 'src=2001:db8:5a::17 dst=2001:db8:ff::2 dport=443','User-Agent: Mozilla/4.0 (compatible; MSIE 7.0)','POST /gate.php HTTP/1.1','beacon interval=60s jitter=20%','TXT query len=212 label=t.example',
 'dmarc=fail spf=softfail dkim=none','Reply-To: refund.dept@freemail.example','IOC: update-check.example','IOC: static-cache.example','ParentImage=WINWORD.EXE Image=powershell.exe',
 'Image=rundll32.exe CommandLine=comsvcs.dll MiniDump','7z.exe a -p -mhe=on archive.7z D:\\Shares\\*','tar czf /var/tmp/.d/dump.tar.gz /var/lib/postgresql',
 'isolate host, keep memory, rotate credentials','chain of custody: image taken, sealed, signed','severity=high confidence=medium','case status: open','mitigation: block egress, reset session tokens'];


const NOTES=['кто открыл вложение?','алиби: не подтверждено','проверь время входа!','слишком чисто...','кто-то был внутри','мотив? деньги?','следуй за логами','это не случайность','найди точку входа','Элементарно.','почему в 03:12?','свидетель лжёт','нет следов взлома?','сверить хэши','кому выгодно?','ещё один хост...'];
const STAMPS=['ВЕЩДОК № 07','СЕКРЕТНО','ПРИОБЩЕНО К ДЕЛУ','ОСМОТРЕНО','ПОДОЗРЕВАЕМЫЙ ?','CHAIN OF CUSTODY','EXHIBIT A-12','ALIBI UNVERIFIED','ДЕЛО ОТКРЫТО','ОТПЕЧАТОК СНЯТ','ПРОТОКОЛ ОСМОТРА'];
const TAPE='МЕСТО ПРОИСШЕСТВИЯ · НЕ ПЕРЕХОДИТЬ · ';
const RED=['████████','[УДАЛЕНО]','[REDACTED]','██ ████ ██','???'];

function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function hash(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}

const MONO='"JetBrains Mono",ui-monospace,Menlo,Consolas,monospace',HAND='"Caveat","Segoe Print","Bradley Hand",cursive';

function fingerprint(g,x,y,s,r){
 g.save();g.translate(x,y);g.rotate((r()-.5)*1.2);g.lineWidth=1.3;
 for(let i=1;i<=9;i++){
  const rx=s*(.14+i*.095),ry=rx*1.28,a0=r()*6.28,gap=.25+r()*.5;
  g.beginPath();g.ellipse(0,0,rx,ry,0,a0,a0+6.28-gap);g.stroke();
  if(i>2&&r()<.6){g.beginPath();g.ellipse(0,0,rx*.985,ry*.985,0,a0+3.4,a0+5.2);g.stroke()}
 }
 g.restore();
}
function stamp(g,x,y,txt,r,d){
 const fs=(15+r()*9)*d;g.save();g.translate(x,y);g.rotate((r()-.5)*.5);
 g.font=`700 ${fs}px ${MONO}`;g.textBaseline='middle';
 const w=g.measureText(txt).width,p=fs*.5;g.lineWidth=2.4*d;g.strokeRect(-p,-fs*.75,w+p*2,fs*1.5);g.lineWidth=1*d;g.strokeRect(-p+4*d,-fs*.75+4*d,w+p*2-8*d,fs*1.5-8*d);
 g.fillText(txt,0,0);g.restore();
}
function note(g,x,y,txt,r,d){
 const fs=(24+r()*14)*d;g.save();g.translate(x,y);g.rotate((r()-.5)*.35);g.font=`700 ${fs}px ${HAND}`;g.textBaseline='alphabetic';
 const w=g.measureText(txt).width;g.fillText(txt,0,0);g.lineWidth=2*d;g.lineCap='round';
 const k=r();
 if(k<.4){g.beginPath();g.ellipse(w/2,-fs*.3,w*.62,fs*.78,0,0,6.28);g.stroke()}
 else if(k<.75){g.beginPath();g.moveTo(-4*d,fs*.18);g.bezierCurveTo(w*.3,fs*.34,w*.6,fs*.06,w+6*d,fs*.24);g.stroke()}
 else{const ax=w+fs*.4,ay=-fs*.3;g.beginPath();g.moveTo(w+6*d,-fs*.3);g.quadraticCurveTo(ax+fs*1.2,ay-fs*.8,ax+fs*2,ay+fs*.6);g.moveTo(ax+fs*2,ay+fs*.6);g.lineTo(ax+fs*1.6,ay+fs*.15);g.moveTo(ax+fs*2,ay+fs*.6);g.lineTo(ax+fs*2.2,ay+.05*fs);g.stroke()}
 g.restore();
}
function tape(g,w,h,r,d){
 g.save();g.translate(w*(.1+r()*.3),h*(.25+r()*.5));g.rotate(-.35+r()*.2);
 const fs=15*d;g.font=`800 ${fs}px ${MONO}`;g.textBaseline='middle';const bw=fs*2;
 g.fillRect(-w,-bw/2-2*d,w*3,2*d);g.fillRect(-w,bw/2,w*3,2*d);
 let t='';while(t.length<260)t+=TAPE;g.letterSpacing=(3*d)+'px';g.fillText(t,-w*.2,0);g.restore();
}

// Непрерывный слой цифровых следов. Строки держат общий ритм,
// но имеют небольшие случайные смещения — фон выглядит живым, а не сеткой карточек.
export function paintWall(g,w,h,d,seed){
 const r=rng(hash(seed)+7),pick=a=>a[Math.floor(r()*a.length)];
 const records=[
  ...F,
  ...NOTES.map(x=>'[FIELD NOTE] '+x),
  ...STAMPS.map(x=>'CASE FILE // '+x),
  'EVIDENCE LOG 03:12:44  |  HOST WS-04  |  STATUS: REVIEW',
  'TRACE ROUTE 10.24.8.16 -> 10.24.8.1 -> 185.199.108.153',
  'SUBJECT: UNKNOWN  //  MOTIVE: UNCONFIRMED  //  LEAD: OPEN',
  'EXHIBIT A-12  |  HASH VERIFIED  |  CHAIN OF CUSTODY: INTACT',
  'SURVEILLANCE // CAMERA 04 // FRAME 00:17:32 // MOTION DETECTED',
  'INCIDENT REPORT  |  CLASSIFICATION: CONFIDENTIAL  |  REV. 04',
  'ACCESS: DENIED  |  BADGE 0441  |  READER NORTH ENTRANCE',
  'FORENSIC ANALYSIS // TIMESTAMP MISMATCH // CHECK ORIGINAL IMAGE',
  'WITNESS STATEMENT: "I LEFT BEFORE MIDNIGHT." // VERIFY ALIBI',
  'CASE #4688 // PERSON OF INTEREST // INTERVIEW PENDING'
 ];
 g.save();
 g.textBaseline='middle';
 // Мелкая базовая типографика создаёт цельную фактуру по всей площади.
 const lineH=Math.max(17,19*d);
 const rowCount=Math.ceil(h*d/lineH)+2;
 for(let row=0;row<rowCount;row++){
  const y=(row*lineH-8*d);
  const fs=(9.5+r()*2.2)*d;
  g.font=`${r()<.16?600:400} ${fs}px ${MONO}`;
  let x=(-r()*220)*d;
  while(x<w*d){
   const txt=pick(records);
   const width=g.measureText(txt).width;
   g.globalAlpha=.22+r()*.16;
   g.save();
   // Очень лёгкое смещение сохраняет порядок, не превращая фон в хаос.
   g.translate(x,y+(r()-.5)*2.5*d);
   g.rotate((r()-.5)*.018);
   g.fillText(txt,0,0);
   g.restore();
   x+=Math.max(width,90*d)+(12+r()*34)*d;
  }
 }
 // Редкие длинные строки и фрагменты хэшей добавляют глубину, не создавая отдельных плашек.
 const accents=Math.round(w*h/19000);
 for(let i=0;i<accents;i++){
  const txt=pick([
   '0x'+Array.from({length:24},()=>Math.floor(r()*16).toString(16)).join(''),
   'SHA256 '+Array.from({length:32},()=>Math.floor(r()*16).toString(16)).join(''),
   'EVIDENCE // '+pick(STAMPS)+' // '+pick(NOTES),
   'LOG ENTRY '+String(Math.floor(r()*24)).padStart(2,'0')+':'+String(Math.floor(r()*60)).padStart(2,'0')+':'+String(Math.floor(r()*60)).padStart(2,'0')+' // REVIEW'
  ]);
  const fs=(9+r()*2)*d;
  g.font=`${fs}px ${MONO}`;
  g.globalAlpha=.24+r()*.14;
  g.fillText(txt,r()*w*d,r()*h*d);
 }
 g.restore();
}
