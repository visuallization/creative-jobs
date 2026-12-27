function validQuality(q,pay){
 if(!q||!Array.isArray(q.ratings)||!Array.isArray(q.notes)||q.ratings.length!==5||q.notes.length!==5)return false
 if(q.annual!==null&&!(pay&&Number.isInteger(q.annual)&&q.annual>0&&q.annual<10000000))return false
 if(typeof q.sample!=='string'||(q.sample&&(!URL.canParse(q.sample)||!q.sample.startsWith('https://')||/["'<>\s]/.test(q.sample))))return false
 if(q.ratings[1]!==null&&!q.sample)return false
 return q.ratings.every((v,i)=>typeof q.notes[i]==='string'&&q.notes[i].length<700&&!/[<>]/.test(q.notes[i])&&(v===null||(Number.isInteger(v)&&v>=0&&v<=5&&q.notes[i].trim())))
}
const key='openings.json'
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
function valid(r){
 if(!Array.isArray(r)||r.length!==12)return false
 const [title,company,city,type,pay,field,quality,logo,bg,color,description,url]=r
 return r.every((v,i)=>[5,6].includes(i)||typeof v==='string'&&v.length<1800&&!/[<>]/.test(v))&&
 title&&company&&description&&['Vienna','Innsbruck'].includes(city)&&[1,2,3,4,5,6,7].includes(field)&&validQuality(quality,pay)&&
 [bg,color].every(c=>/^(#[0-9a-f]{6}|white|black)$/i.test(c))&&/^https:\/\/[^"'<>\s\\]+$/.test(url)&&URL.canParse(url)
}
const identity=r=>r.slice(0,3).join('|').toLowerCase().replace(/[^a-z0-9äöüß]/g,'')
export default {async fetch(req,env){
 const path=new URL(req.url).pathname.slice(1)||'index.html'
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
 if(path==='refresh')return new Response(files['REFRESH.md'],{headers})
 if(path==='feed'||path==='board.js'){
 const file=await env.BUCKET.get(key)
 const old=file?await file.json():{...JSON.parse(files['seed.json']),revision:0,fresh:[]}
 if(req.method==='PUT'&&path==='feed'){
 if(req.headers.has('oai-authenticated-user-id')||!req.headers.get('content-type')?.startsWith('application/json'))return json({error:'Service only'},403)
 const data=await req.json().catch(()=>null)
 if(data?.revision!==old.revision)return json({error:'Read latest feed'},409)
 const {jobs,checked}=data
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Vienna'}).format(new Date())
 if(checked!==today||checked<old.checked||!Array.isArray(jobs)||jobs.length>500||(!jobs.length&&!data.confirmAllClosed)||!jobs.every(valid)||new Set(jobs.map(r=>r[11])).size!==jobs.length||new Set(jobs.map(identity)).size!==jobs.length)return json({error:'Invalid date, rows or duplicates'},400)
 const fresh=jobs.filter(r=>{
 const match=old.jobs.find(p=>p[11]===r[11]||identity(p)===identity(r))
 return !match||checked===old.checked&&old.fresh.includes(match[11])
 }).map(r=>r[11])
 jobs.sort((a,b)=>Number(fresh.includes(b[11]))-Number(fresh.includes(a[11])))
 const next={checked,jobs,fresh,revision:old.revision+1}
 const saved=await env.BUCKET.put(key,JSON.stringify(next),{onlyIf:file?{etagMatches:file.etag}:{etagDoesNotMatch:'*'}})
 return saved?json(next):json({error:'Concurrent edit'},409)
 }
 if(old.jobs.some(j=>typeof j[6]==='number')){
 const seed=JSON.parse(files['seed.json']).jobs
 old.jobs=old.jobs.map(j=>{
 if(typeof j[6]!=='number')return j
 const hit=seed.find(row=>identity(row)===identity(j))
 j[6]=hit?.[6]??{ratings:Array(5).fill(null),notes:Array(5).fill(''),annual:null,sample:''}
 return j
 })
 }
 if(path==='feed')return json(old)
 return new Response('const board='+JSON.stringify(old)+';', {headers:{...headers,'Content-Type':'application/javascript; charset=utf-8'}})
 }
 const mime={'index.html':'text/html','jobs.js':'application/javascript','pencil.svg':'image/svg+xml'}
 if(!Object.hasOwn(mime,path))return new Response('Not found',{status:404})
 return new Response(files[path],{headers:{...headers,'Content-Type':mime[path]+'; charset=utf-8'}})
}}
