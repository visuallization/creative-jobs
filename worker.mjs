export default {async fetch(req,env,ctx){
 const path=new URL(req.url).pathname.slice(1)||'index.html'
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
 if(path==='mail-test'&&req.method==='POST'&&env.MAIL_SETUP&&req.headers.get('X-Setup')===env.MAIL_SETUP)return Response.json(await emailAlert(env,'Both boards','Test'),{headers})
 if(path==="email")return emailSetup(req,env,headers)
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
   if(env.MAIL_KEY){
    const board=body.board==='illustration'?'Worldwide illustration':body.board==='design'?'Creative jobs in Austria':'Creative jobs'
    const delivery=emailAlert(env,board,category).then(status=>{
     if(!status.accepted)console.warn('Email unavailable',status.code)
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

const configName='private/email.v1'
async function mailKey(env){
 return crypto.subtle.importKey('raw',Uint8Array.from(atob(env.MAIL_KEY),c=>c.charCodeAt(0)),'AES-GCM',false,['encrypt','decrypt'])
}
async function emailSetup(req,env,headers){
 const html=(body,status=200)=>new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Feedback alerts</title>
 <style>*{box-sizing:border-box}body{background:#faf9f5;color:#191918;font:16px/1.5 system-ui;margin:0 auto;padding:7vh 6%;max-width:740px}h1{font-size:clamp(32px,6vw,48px);letter-spacing:-.05em;line-height:1.1}li{margin:16px 0}a{color:#443590}button,input,code{font:inherit;border:1px solid #222;border-radius:10px;padding:12px;display:block;margin:10px 0}input{width:100%}button{background:#191918;color:white;cursor:pointer;font-weight:600}code{background:#ffdf71;font-family:monospace;overflow-wrap:anywhere;user-select:all}</style>
 <main><a href="/">← Creative jobs</a><h1>Email alerts</h1>${body}</main></html>`,{status,headers:{...headers,'Content-Type':'text/html;charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'",'Referrer-Policy':'same-origin','X-Robots-Tag':'noindex'}})
 const id=req.headers.get('oai-authenticated-user-id')
 const email=req.headers.get('oai-authenticated-user-email')
 if(!id||!email)return html('<p>Only the board administrator can set up alerts.</p><a target="_top" href="/signin-with-chatgpt?return_to=%2Femail">Sign in with ChatGPT</a>',401)
 if(!env.MAIL_KEY||email.toLowerCase()!==env.FEEDBACK_EMAIL)return html('This account does not have permission to change alerts.',403)
 const back='<p><a href="/email">Email settings</a></p>'
 if(req.method==='GET'){
  const connected=await env.BUCKET.head(configName)
  return html(`<p>Feedback from both boards goes to your administrator address via <b>${connected?'Resend':'FormSubmit'}</b>. Alerts include the board, category and time. Visitor messages stay private.</p>
  <form method="post"><button name="action" value="test">Send test email</button></form>
  ${connected?'<form method="post"><button name="action" value="reset">Switch back to FormSubmit</button></form>':
  '<h2>Switch to Resend</h2><p>If FormSubmit fails, sign up for <a href="https://resend.com/api-keys" target="_blank" rel="noopener noreferrer">Resend</a> using your administrator email. Create a key with sending access only. Enter it here to send a test to your own address. The key is stored encrypted only after acceptance.</p><form method="post" autocomplete="off"><label>Resend API key<input name="key" type="password" required maxlength="200" autocomplete="off"></label><button name="action" value="connect">Test and connect</button></form>'}`)
 }
 if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin)return html('Request blocked.',403)
 const form=await req.formData()
 const action=form.get('action')
 if(action==='reset'){
  await env.BUCKET.delete(configName)
  return html('Resend disconnected.'+back)
 }
 const key=action==='connect'?String(form.get('key')).trim():null
 if(action!=='test'&&!(action==='connect'&&/^re_[a-zA-Z0-9_-]{10,190}$/.test(key)))return html('Check the API key.'+back,400)
 const status=await emailAlert(env,'Both boards','Test',key)
 if(!status.accepted)return html((status.activation?'Check your inbox for a confirmation link.':'Email request failed ('+status.code+'). Check your provider settings.')+back,400)
 if(key){
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},await mailKey(env),new TextEncoder().encode(key))
  await env.BUCKET.put(configName,new Uint8Array([...iv,...new Uint8Array(data)]))
 }
 return html('The provider accepted the request. Check your inbox and spam folder for a test email or activation link.'+back)
}

async function emailAlert(env,board,category,key=null){
 try{
  if(!key){
   const saved=await env.BUCKET.get(configName)
   if(saved){
    const bytes=new Uint8Array(await saved.arrayBuffer())
    key=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},await mailKey(env),bytes.slice(12)))
   }
  }
  const time=new Date().toLocaleString('en-GB',{timeZone:'Europe/Vienna',dateStyle:'medium',timeStyle:'short'})
  const subject=category==='Test'?'Creative jobs · Email test':'New feedback · '+board+' · '+category
  const text=board+' · '+category+' · '+time+' (Vienna)\n\n'+(category==='Test'?'This is a test of your feedback alerts.':'Ask ChatGPT to review the new feedback in your private inbox.')
  const headers={'Content-Type':'application/json','Accept':'application/json'}
  if(key)headers.Authorization='Bearer '+key
  else headers.Referer='https://formwork-at-jobs.devops803140.chatgpt.site/'
  const res=await fetch(key?'https://api.resend.com/emails':'https://formsubmit.co/ajax/'+env.FEEDBACK_EMAIL,{
   method:'POST',headers,redirect:'error',signal:AbortSignal.timeout(24000),
   body:JSON.stringify(key?{from:'Creative Jobs <onboarding@resend.dev>',to:[env.FEEDBACK_EMAIL],subject,text}:{_subject:subject,_captcha:'false',message:text})
  })
  const data=await res.json().catch(()=>({}))
  return {code:res.status,accepted:res.ok&&(key?!!data.id:String(data.success)==='true'),activation:/activat|confirm/i.test(data.message||'')}
 }catch{return {code:0,accepted:false}}
}
