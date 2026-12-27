export default {async fetch(req,env){
 const path=new URL(req.url).pathname.slice(1)||'index.html'
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
 if(path==="feedback")return submitFeedback(req,env,headers)
 if(!['GET','HEAD'].includes(req.method))return new Response('Read only',{status:405,headers})
 if(path==='comics'||path==='comics/')return new Response(files['comics.html'],{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})
 if(path==='comics/feed')return new Response(files['comics.json'],{headers:{...headers,'Content-Type':'application/json; charset=utf-8'}})
 if(path==='comic-board.js')return new Response('const board='+files['comics.json']+';', {headers:{...headers,'Content-Type':'application/javascript; charset=utf-8'}})
 if(path==='refresh')return new Response(files['REFRESH.md'],{headers})
 if(path==='feed')return new Response(files['seed.json'],{headers:{...headers,'Content-Type':'application/json'}})
 if(path==='board.js')return new Response('const board='+files['seed.json']+';', {headers:{...headers,'Content-Type':'application/javascript; charset=utf-8'}})
 const mime={'rocket.svg':'image/svg+xml','comic.css':'text/css','comics.js':'application/javascript','feedback.js':'application/javascript','index.html':'text/html','jobs.js':'application/javascript','pencil.svg':'image/svg+xml'}
 if(!Object.hasOwn(mime,path))return new Response('Not found',{status:404})
 return new Response(files[path],{headers:{...headers,'Content-Type':mime[path]+'; charset=utf-8'}})
}}

async function submitFeedback(req,env,headers){
 const reply=status=>new Response(null,{status,headers})
 if(req.method!=='POST')return reply(405)
 if(req.headers.get('sec-fetch-site')==='cross-site')return reply(403)
 if(req.headers.get('content-type')?.split(';')[0].trim()!=='application/json')return reply(415)
 if(Number(req.headers.get('content-length'))>12000)return reply(413)
 let body
 try{
  let size=0,raw=''
  const decoder=new TextDecoder()
  for await(const chunk of req.body){
   size+=chunk.length
   if(size>12000)return reply(413)
   raw+=decoder.decode(chunk,{stream:true})
  }
  body=JSON.parse(raw+decoder.decode())
 }catch{return reply(400)}
 const {id,category,message,website}=body||{}
 if(website||typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id)||
   !['Feature idea','Report a problem','Other'].includes(category)||
   typeof message!=='string'||!message.trim()||message.length>1500||message.includes('\0'))return reply(400)
 try{
  const result=await env.DB.prepare(`INSERT INTO feedback (id,category,message)
    SELECT ?,?,? WHERE (SELECT COUNT(*) FROM feedback WHERE submitted_at >= datetime('now','-1 minute')) < 60
    ON CONFLICT(id) DO NOTHING`).bind(id,category,message.trim()).run()
  if(result.meta.changes)return reply(201)
  const retry=await env.DB.prepare('SELECT 1 FROM feedback WHERE id=? AND category=? AND message=?').bind(id,category,message.trim()).first()
  return reply(retry?204:429)
 }catch{return reply(503)}
}
