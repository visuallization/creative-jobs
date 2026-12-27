const $=id=>document.getElementById(id)
const {jobs,checked,fresh}=board
const marks=new Set(JSON.parse(localStorage.getItem('savedComics')||'[]'))
const icons={pen:'M4 20l2-6L18 2l4 4L10 18zM15 5l4 4M6 14l4 4',pin:'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M2 12h20M12 2q-9 10 0 20q9-10 0-20',cash:'M2 5h20v14H2zM15 12a3 3 0 1 0-6 0a3 3 0 1 0 6 0M5 12h.2M19 12h-.2',level:'M4 20v-4h3v4zM11 20V10h3v10zM18 20V4h3v16z',mark:'M5 3h14v18l-7-5-7 5z',down:'M6 9l6 6 6-6',book:'M3 4h18v16H3zM3 12h18M10 4v8M15 12v8',arrow:'M5 19L19 5M6 5h13v13',time:'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M12 6v6l4 2'}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[k]+'"/></svg>'
const esc=v=>v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const menus=[['format','All formats','book'],['payment','All pay types','cash']]
$('filters').innerHTML=menus.map(([key,title,glyph])=>'<label>'+icon(glyph)+'<select id="'+key+'" aria-label="'+title+'"><option value="">'+title+'</option>'+[...new Set(jobs.map(j=>j[key]))].sort().map(v=>'<option>'+esc(v)+'</option>').join('')+'</select>'+icon('down')+'</label>').join('')+'<div class="quality"><button id="quoted" role="switch" aria-checked="false"><span class="track"></span>Budget listed</button></div>'
document.querySelector('.row small').textContent='Checked '+new Date(checked+'T12:00Z').toLocaleDateString('en-GB',{timeZone:'Europe/Vienna',day:'numeric',month:'short',year:'numeric'})
let only=false,quoted=false,observer,limit=8,category=''
const categories=[['allArt',''],['comicArt','Comics'],['otherArt','Illustration']]
function updateFormats(){
 const formats=[...new Set(jobs.filter(j=>!category||category===j.group).map(j=>j.format))].sort()
 $('format').innerHTML='<option value="">All formats</option>'+formats.map(v=>'<option>'+esc(v)+'</option>').join('')
 $('format').value=''
}
for(const [id,value] of categories)$(id).onclick=()=>{
 if(category===value)return
 category=value
 updateFormats()
 render()
}
function show(html){
 $('content').innerHTML=html
 $('modal').showModal()
 $('modal').scrollTop=0
}
function reset(){
 menus.forEach(([key])=>$(key).value='')
 category='';updateFormats()
 quoted=only=false
 render()
}
$('home').onclick=reset
$('filters').onchange=()=>render()
$('quoted').onclick=()=>{quoted=!quoted;render()}
$('saved').onclick=()=>{only=!only;render()}
const directories=[
 ['Twine','www.twine.net/jobs/illustrator'],['Work With Indies','www.workwithindies.com'],['Remotive','remotive.com'],['Upwork','www.upwork.com/freelance-jobs/illustration/'],
 ['ArtStation','www.artstation.com/jobs'],['GameJobs','gamejobs.co'],['Hitmarker','hitmarker.net/jobs'],['Dribbble','dribbble.com/jobs'],['Behance','www.behance.net/joblist'],['GlobalComix','globalcomix.com/talent/projects/'],['Comics Jobs','comics-jobs.com'],['Freelancer','www.freelancer.com/jobs/illustration/'],['Contra','contra.com'],['We Work Remotely','weworkremotely.com']
]
$('sources').onclick=()=>{
 const counts=new Map()
 for(const job of jobs)counts.set(job.source,(counts.get(job.source)||0)+1)
 const links=present=>directories.filter(([name])=>counts.has(name)===present).map(([name,url])=>'<a class="example" target="_blank" rel="noopener noreferrer" href="https://'+url+'">'+name+(present?' · '+counts.get(name):'')+icon('arrow')+'</a>').join('')
 const direct=[...counts].filter(([name])=>!directories.some(([s])=>s===name)).map(([name,n])=>esc(name)+' · '+n).join(', ')
 show('<h2>Worldwide illustration work</h2><p>We look for paid projects that explicitly accept remote applicants worldwide. Each card names its source and links to the original brief.</p><section class="directory"><h3>On the board now</h3>'+links(true)+(direct?'<p>'+direct+'</p>':'')+'</section><section class="directory"><h3>Also in the daily search</h3>'+links(false)+'</section><p>We also look at publisher, studio and client websites. Coverage depends on public access. Confirm availability, fees and usage rights with the client.</p>')
}
function header(){
 for(const [id,value] of categories)$(id).setAttribute('aria-pressed',category===value)
 $('saved').innerHTML=icon('mark')+(only?'All jobs':'Saved jobs')+' <span class="count">'+jobs.filter(j=>marks.has(j.url)).length+'</span>'
 $('quoted').setAttribute('aria-checked',quoted)
}
function card(job){
 const {title,source,client,format,payment,pay,level,scope,details,terms,url}=job
 const article=document.createElement('article')
 const tag='<span class="badge regular">'+esc(format)+'</span>'+(fresh.includes(url)?'<span class="badge">New</span>':'')
 const stamp='<div class="logo panelInk" aria-hidden="true">'+icon(job.group==='Comics'?'book':'pen')+'</div>'
 const meta='<div class="meta"><strong>'+esc(client)+'</strong><span class="origin">'+esc(source)+'</span><span>'+icon('pin')+'Remote worldwide</span><span>'+icon('cash')+esc(pay||(payment==='Open to offers'?payment:payment+' · rate not listed'))+'</span><span>'+icon('level')+esc(level)+'</span></div>'
 const timing='<div class="scope">'+icon('time')+esc(scope)+'</div>'
 article.innerHTML=stamp+'<div class="details"><div class="line"><button class="title">'+esc(title)+'</button>'+tag+'</div>'+meta+timing+deadlineInfo(url)+'</div><button class="save" aria-label="Save '+esc(title)+'" aria-pressed="'+marks.has(url)+'">'+icon('mark')+'</button>'+icon('arrow')
 article.onclick=e=>{
  const button=e.target.closest('.save')
  if(button){
   if(marks.has(url))marks.delete(url);else marks.add(url)
   localStorage.setItem('savedComics',JSON.stringify([...marks]))
   if(only)render(limit);else{header();button.setAttribute('aria-pressed',marks.has(url))}
   return
  }
  show(tag+'<h2>'+esc(title)+'</h2>'+meta+timing+deadlineInfo(url,true)+'<p>'+esc(details)+'</p>'+(terms?'<p class="level-note"><b>Before applying</b><br>'+esc(terms)+'</p>':'')+'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">View brief on '+esc(source)+' '+icon('arrow')+'</a>')
 }
 return article
}
function render(size=8){
 observer?.disconnect()
 header()
 const matches=jobs.filter(j=>!deadlinePassed(j.url)&&(!category||j.group===category)&&(!only||marks.has(j.url))&&(!quoted||j.pay)&&menus.every(([key])=>!$(key).value||$(key).value===j[key]))
 const list=$('list'),more=$('more')
 list.innerHTML=''
 limit=0
 $('total').textContent=matches.length+(only?' saved project':' project')+(matches.length===1?'':'s')
 function append(n){
  const end=Math.min(limit+n,matches.length)
  while(limit<end)list.append(card(matches[limit++]))
  more.hidden=limit===matches.length
  if(more.hidden)observer?.disconnect()
  else more.textContent='Show more · '+(matches.length-limit)+' remaining'
 }
 more.onclick=()=>append(8)
 append(size)
 if(!matches.length){
  list.innerHTML='<div class="empty">'+(only&&!jobs.some(j=>marks.has(j.url))?'Bookmark a project to save it here.':'No projects match these filters.')+'<button class="pill">Show all projects</button></div>'
  list.querySelector('button').onclick=reset
 }else if(!more.hidden&&'IntersectionObserver' in window){
  const watch=new IntersectionObserver(entries=>{if(observer===watch&&entries.some(e=>e.isIntersecting))append(8)},{rootMargin:'250px 0px'})
  observer=watch;watch.observe(more)
 }
}
render()
