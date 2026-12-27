export default {async fetch(req,env,ctx){
 const path=new URL(req.url).pathname.slice(1)||'index.html'
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
 if(path==="telegram")return telegramSetup(req,env,headers)
 if(path==="feedback")return submitFeedback(req,env,headers,ctx)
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

async function submitFeedback(req,env,headers,ctx){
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
  if(result.meta.changes){
   if(env.TG_KEY){
    const board=body.board==='illustration'?'Worldwide illustration':body.board==='design'?'Creative jobs in Austria':'Creative jobs'
    const delivery=telegramAlert(env,board,category).then(status=>{
     if(!status.accepted)console.warn('Telegram unavailable',status.code)
    })
    if(ctx?.waitUntil)ctx.waitUntil(delivery)
    else await delivery
   }
   return reply(201)
  }
  const retry=await env.DB.prepare('SELECT 1 FROM feedback WHERE id=? AND category=? AND message=?').bind(id,category,message.trim()).first()
  return reply(retry?204:429)
 }catch{return reply(503)}
}

const configName='private/telegram.v1'
async function tgKey(env){
 return crypto.subtle.importKey('raw',Uint8Array.from(atob(env.TG_KEY),c=>c.charCodeAt(0)),'AES-GCM',false,['encrypt','decrypt'])
}
async function telegram(token,method,payload){
 const res=await fetch('https://api.telegram.org/bot'+token+'/'+method,{
  method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},
  signal:AbortSignal.timeout(12000),body:JSON.stringify(payload)
 })
 const data=await res.json()
 if(!res.ok||!data.ok)throw Error('Telegram request failed')
 return data.result
}
async function telegramAlert(env,board,category){
 try{
  const saved=await env.BUCKET.get(configName)
  if(!saved)return {accepted:true}
  const bytes=new Uint8Array(await saved.arrayBuffer())
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},await tgKey(env),bytes.slice(12))
  const {token,chat_id}=JSON.parse(new TextDecoder().decode(plain))
  const time=new Date().toLocaleString('en-GB',{timeZone:'Europe/Vienna',dateStyle:'medium',timeStyle:'short'})
  await telegram(token,'sendMessage',{chat_id,text:'New feedback · '+category+'\n'+board+'\n'+time+' (Vienna)\n\nAsk ChatGPT to review the private feedback inbox.'})
  return {accepted:true}
 }catch{return {accepted:false,code:'delivery'}}
}

async function telegramSetup(req,env,headers){
 const html=(body,status=200)=>new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Feedback alerts</title>
 <style>*{box-sizing:border-box}body{background:#faf9f5;color:#191918;font:16px/1.5 system-ui;margin:0 auto;padding:7vh 6%;max-width:740px}h1{font-size:clamp(32px,6vw,48px);letter-spacing:-.05em;line-height:1.1}li{margin:16px 0}a{color:#443590}button,input,code{font:inherit;border:1px solid #222;border-radius:10px;padding:12px;display:block;margin:10px 0}input{width:100%}button{background:#191918;color:white;cursor:pointer;font-weight:600}code{background:#ffdf71;font-family:monospace;overflow-wrap:anywhere;user-select:all}</style>
 <main><a href="/">← Creative jobs</a><h1>Telegram alerts</h1>${body}</main></html>`,{status,headers:{...headers,'Content-Type':'text/html;charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'",'Referrer-Policy':'same-origin','X-Robots-Tag':'noindex'}})
 const id=req.headers.get('oai-authenticated-user-id')
 const email=req.headers.get('oai-authenticated-user-email')
 if(!id||!email)return html('<p>Only the board administrator can set up alerts.</p><a target="_top" href="/signin-with-chatgpt?return_to=%2Ftelegram">Sign in with ChatGPT</a>',401)
 if(!env.TG_KEY||email.toLowerCase()!==env.TG_ADMIN)return html('This account does not have permission to change alerts.',403)
 const retry=msg=>html('<p>'+msg+'</p><a href="/telegram">Try again with a new code</a>',400)
 if(req.method==='GET'){
  if(await env.BUCKET.head(configName))return html('<p>Connected. Both boards send alerts to your paired chat.</p><form method="post"><button name="disconnect" value="yes">Disconnect Telegram</button></form>')
  const code='pair-'+crypto.randomUUID().slice(0,18)
  return html(`<p>Connect both job boards to one private chat. Only the board, category and time are sent.</p>
  <ol><li>Open <a href="https://t.me/BotFather" target="_blank" rel="noopener noreferrer">BotFather</a> in Telegram. Send <b>/newbot</b> and follow the prompts to create a dedicated bot. Keep its token private.</li>
  <li>Open your new bot, tap <b>Start</b> and send this exact message in your private chat.<code>${code}</code></li>
  <li>Paste the token from BotFather below. We’ll send a test message and save the connection encrypted if Telegram accepts it.</li></ol>
  <form method="post" autocomplete="off"><input type="hidden" name="code" value="${code}"><label>Bot token<input type="password" name="token" autocomplete="off" required maxlength="160"></label><button>Connect and send test</button></form>`)
 }
 if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin)return html('Request blocked.',403)
 const form=await req.formData()
 if(form.get('disconnect')==='yes'){
  await env.BUCKET.delete(configName)
  return html('<p>Disconnected.</p><a href="/telegram">Set up again</a>')
 }
 const token=String(form.get('token')).trim(),code=form.get('code')
 if(!/^\d{5,16}:[\w-]{25,130}$/.test(token)||!/^pair-[a-f0-9-]{18}$/.test(code))return retry('Check the token and pairing code.')
 if(await env.BUCKET.head(configName))return html('Already connected.')
 try{
  const updates=await telegram(token,'getUpdates',{timeout:0,limit:100})
  const m=updates.map(u=>u.message).find(m=>m?.chat.type==='private'&&m.from?.id===m.chat.id&&m.text===code&&m.date*1000>Date.now()-900000)
  if(!m)return retry('No matching private message found. Send the code to your new bot within 15 minutes of connecting.')
  const chat_id=m.chat.id
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},await tgKey(env),new TextEncoder().encode(JSON.stringify({token,chat_id})))
  await telegram(token,'sendMessage',{chat_id,text:'Test from Creative jobs. Feedback alerts for both boards will arrive here.'})
  await env.BUCKET.put(configName,new Uint8Array([...iv,...new Uint8Array(data)]))
  return Response.redirect(new URL('/telegram',req.url),303)
 }catch{return retry('Connection failed. Check your dedicated bot token and try again.')}
}
