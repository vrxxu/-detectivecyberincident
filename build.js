import * as esbuild from 'esbuild';
import {copyFile,mkdir} from 'node:fs/promises';
const watch=process.argv.includes('--watch');
await mkdir('dist',{recursive:true});await copyFile('client/index.html','dist/index.html');
const opts={entryPoints:{app:'client/src/main.jsx'},bundle:true,outdir:'dist',jsx:'automatic',minify:!watch,sourcemap:watch,
 define:{'process.env.NODE_ENV':JSON.stringify(watch?'development':'production')}};
if(watch){await(await esbuild.context(opts)).watch();console.log('Слежу за изменениями клиента…')}else await esbuild.build(opts);
