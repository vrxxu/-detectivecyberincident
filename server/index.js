import {createServer} from './app.js';
const port=Number(process.env.PORT)||3000;
createServer().listen(port,()=>console.log(`Дежурный аналитик: http://localhost:${port}  (ИИ ${process.env.ANTHROPIC_API_KEY?'включён':'выключен'})`));
