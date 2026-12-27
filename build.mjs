import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
for(const d of ['server','.openai'])mkdirSync('dist/'+d,{recursive:true})
const assets=Object.fromEntries(['comics.json','comic.css','comics.js','rocket.svg','index.html','feedback.js','jobs.js','pencil.svg','seed.json','REFRESH.md'].map(k=>[k,read(k==='REFRESH.md'?k:'web/'+k,'utf8')]))
const deadlines=read('web/deadlines.js','utf8')
for(const file of ['jobs.js','comics.js'])assets[file]=deadlines+'\n'+assets[file]
import {verify,verifyComics} from './validate.mjs'
verify(JSON.parse(assets['seed.json']))
verifyComics(JSON.parse(assets['comics.json']))
assets['comics.html']=assets['index.html']
 .replace('<body>','<body class="ink">')
 .replace('Creative jobs in Vienna and Innsbruck','Remote comics and illustration jobs worldwide')
 .replace('href="/" aria-current="page"','href="/"')
 .replace('href="/comics"','href="/comics" aria-current="page"')
 .replace('<h1>Creative jobs</h1>','<h1>Illustration jobs</h1>')
 .replace('Handpicked openings for graphic designers, illustrators and UX designers in Vienna and Innsbruck.','Remote work worldwide. Draw comics, illustrate books, or create art for brands and games.')
 .replace('<main>', '<main><div class="artTypes" role="group" aria-label="Illustration category"><button id="allArt">All projects</button><button id="comicArt">Comics</button><button id="otherArt">Other illustration</button></div>')
 .replace('/pencil.svg','/rocket.svg')
 .replace('/board.js','/comic-board.js')
 .replace('/jobs.js','/comics.js')
 .replace('Saved jobs stay in this browser.', 'Saved projects stay in this browser, separate from your Austrian jobs.')
write('dist/server/index.js','const files='+JSON.stringify(assets)+';\n'+read('worker.mjs','utf8'))
write('dist/.openai/hosting.json',read('.openai/hosting.json'))
