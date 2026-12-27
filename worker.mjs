export default {async fetch(req){
 const path=new URL(req.url).pathname.slice(1)||'index.html'
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
 if(!['GET','HEAD'].includes(req.method))return new Response('Read only',{status:405,headers})
 if(path==='refresh')return new Response(files['REFRESH.md'],{headers})
 if(path==='feed')return new Response(files['seed.json'],{headers:{...headers,'Content-Type':'application/json'}})
 if(path==='board.js')return new Response('const board='+files['seed.json']+';', {headers:{...headers,'Content-Type':'application/javascript; charset=utf-8'}})
 const mime={'index.html':'text/html','jobs.js':'application/javascript','pencil.svg':'image/svg+xml'}
 if(!Object.hasOwn(mime,path))return new Response('Not found',{status:404})
 return new Response(files[path],{headers:{...headers,'Content-Type':mime[path]+'; charset=utf-8'}})
}}
