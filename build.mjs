import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
for(const d of ['server','.openai'])mkdirSync('dist/'+d,{recursive:true})
const assets=Object.fromEntries(['index.html','feedback.js','jobs.js','pencil.svg','seed.json','REFRESH.md'].map(k=>[k,read(k==='REFRESH.md'?k:'web/'+k,'utf8')]))
import {verify} from './validate.mjs'
verify(JSON.parse(assets['seed.json']))
write('dist/server/index.js','const files='+JSON.stringify(assets)+';\n'+read('worker.mjs','utf8'))
write('dist/.openai/hosting.json',read('.openai/hosting.json'))
