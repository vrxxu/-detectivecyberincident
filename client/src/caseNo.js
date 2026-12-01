// Номер дела из ключа сценария: у одного дела всегда один номер
export default function caseNo(key){let h=0;for(const c of String(key||'0'))h=(h*31+c.charCodeAt(0))>>>0;return String(h%9000+1000)}
