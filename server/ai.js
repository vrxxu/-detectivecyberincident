import {aiPrompt,sanitizeParams} from '../shared/scenario.js';

export function createAI({apiKey,model='claude-haiku-5-5',fetchImpl=fetch}={}){
 async function call(prompt,max_tokens){
  const r=await fetchImpl('https://api.anthropic.com/v1/messages',{method:'POST',signal:AbortSignal.timeout(60000),
   headers:{'content-type':'application/json','x-api-key':apiKey,'anthropic-version':'2023-06-01'},
   body:JSON.stringify({model,max_tokens,messages:[{role:'user',content:prompt}]})});
  if(!r.ok)throw new Error('Claude API: HTTP '+r.status);
  const text=(await r.json()).content?.filter(b=>b.type==='text').map(b=>b.text).join('')||'';
  if(!text)throw new Error('Claude API: пустой ответ');
  return text;
 }
 return {
  enabled:!!apiKey,
  async scenario(theme){const t=await call(aiPrompt(theme),1500);return sanitizeParams(JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1)))},
  ask(question,evidence){return call(`Ты Байт, дружелюбный наставник в учебной игре по расследованию киберинцидентов. Отвечай по-русски, кратко (до 80 слов), объясняй понятия защиты и методы анализа. Не называй готовые ответы расследования и не помогай атаковать реальные системы.\nСобранные игроком улики: ${evidence||'пока ничего'}.\nВопрос игрока: ${question}`,500)}
 };
}
