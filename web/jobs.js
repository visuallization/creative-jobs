const labels=['Creative ownership','Design portfolio','Salary competitiveness','Projects & clients','Conditions & flexibility','Professional development']
const weights=[25,20,20,15,10,10]
const money=n=>'€'+Math.round(n).toLocaleString('en-GB')
function assess(row,rows){
 const q=row[6]
 const {ratings,notes,annual,sample}=q
 const ux=!!(row[5]&4)
 const peers=rows.filter(r=>!!(r[5]&4)===ux&&r[6].annual).map(r=>r[6].annual).sort((a,b)=>a-b)
 const mid=Math.floor(peers.length/2)
 const median=peers.length>=3?(peers[mid]+peers[Math.floor((peers.length-1)/2)])/2:null
 const ratio=annual&&median?annual/median:null
 const pay=ratio===null?null:ratio>=1.15?5:ratio>=1.05?4:ratio>=.95?3:ratio>=.85?2:1
 const payNote=pay===null?'No comparable full-time salary or too few peers.':money(annual)+' annual starting figure vs '+money(median)+' median across '+peers.length+' '+(ux?'UX':'graphic design and illustration')+' openings on this board.'
 const levels=[...ratings],evidence=[...notes]
 levels.splice(2,0,pay);evidence.splice(2,0,payNote)
 const parts=levels.map((n,i)=>({points:n===null?null:n*weights[i]/5,note:evidence[i],weight:weights[i],label:labels[i]}))
 const base=parts.reduce((sum,p)=>sum+(p.points||0),0)
 const unknown=parts.filter(p=>p.points===null).reduce((sum,p)=>sum+p.weight,0)
 const top=parts.filter(p=>p.points!==null&&p.label!==labels[2]).sort((a,b)=>b.points/b.weight-a.points/a.weight||b.weight-a.weight)[0]
 const review=q.kununu
 const included=review?.count>=5
 const score=included?Math.round(base*0.85+review.score*3):base
 return {parts,base,review,included,score,unknown,sample,high:score>=75,reason:top?.note||''}
}
const [home,filters,saved,total,list,modal,content]=["home","filters","saved","total","list","modal","content"].map(id=>document.getElementById(id))
const {jobs,checked,fresh}=board
function displayDate(){
document.querySelector(".row small").textContent="Checked "+new Date(checked+"T12:00Z").toLocaleDateString("en-GB",{timeZone:"Europe/Vienna",day:"numeric",month:"short",year:"numeric"})
}
const paths={level:'M4 20v-4h3v4zM11 20V10h3v10zM18 20V4h3v16z',pin:'M20 10Q20 15 12 22Q4 15 4 10A8 8 0 1 1 20 10M15 10a3 3 0 1 0-6 0a3 3 0 1 0 6 0',pen:'M4 20l2-6L18 2l4 4L10 18zM15 5l4 4M6 14l4 4',bag:'M2 7h20v14H2zM8 7V3h8v4M7 7v14M17 7v14',down:'M6 9l6 6 6-6',mark:'M5 3h14v18l-7-5-7 5z',info:'M22 12a10 10 0 1 0-20 0a10 10 0 1 0 20 0M12 11v5m0-9v.4',star:'M10 3Q10 12 2 13Q10 14 10 22Q11 14 19 13Q11 12 10 3M19 2v6m-3-3h6',cash:'M2 5h20v14H2zM15 12a3 3 0 1 0-6 0a3 3 0 1 0 6 0M5 12h.2M19 12h-.2',arrow:'M5 19L19 5M6 5h13v13'}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>'
let marks=new Set(JSON.parse(localStorage.formwork||'[]')),only=false,quality=false
if(marks.delete('https://www.karriere.at/jobs/10038234')){marks.add('https://www.veritas.at/offene-stellen');localStorage.formwork=JSON.stringify([...marks])}
filters.innerHTML=[['pin','All cities','Vienna','Innsbruck'],['pen','All disciplines','Graphic design','Illustration','UX design'],['level','All levels','Internship','Junior','Mid-level','Senior','Lead','Not specified']].map(([i,...a])=>'<label>'+icon(i)+'<select aria-label="'+(i==='level'?'Seniority level':a[0])+'">'+a.map(v=>'<option>'+v+'</option>').join('')+'</select>'+icon('down')+'</label>').join('')+'<div class="hours" role="group" aria-label="Working hours"><button id="anyHours">All hours</button><button id="partHours">Part-time</button><button id="fullHours">Full-time</button></div><div class=quality><button id=hq role=switch><span class=track></span>'+icon('star')+'High quality</button><button id=why aria-label="Quality criteria">'+icon('info')+'</button></div>'
const hq=document.getElementById("hq"),why=document.getElementById("why")
const selects=[...document.querySelectorAll('select')]
function show(html){content.innerHTML=html;modal.showModal();modal.scrollTop=0}
const criteria='<p>High quality starts at <b>75 out of 100</b>. Six design factors form the base score. Unverified design factors earn no points. With at least five employee reviews, the base counts for 85% and employee satisfaction for 15%. We round the result to the nearest point. Otherwise the base counts for 100%.</p>'
const method='<details><summary>How the scores work</summary>'+criteria+'<p>Editorial ratings range from limited scope (1) to strong evidence (5). We look for creative decisions you own, relevant design work with a clear rationale, varied briefs, flexible conditions and concrete learning support. A company’s past work illustrates its design practice. Your assignment may differ.</p><p>Pay compares advertised gross starting figures within UX or graphic design and illustration. We use full-time equivalents, the lower end of ranges and an estimated 14 payments for monthly salaries. Internships and unclear part-time rates are excluded. This small sample mixes experience levels.</p><p>Below 85% of the median earns 4 points. At 85%, 95%, 105% and 115%, the score rises to 8, 12, 16 and 20. At least three figures are required.</p></details>'
why.onclick=()=>show('<h2>High quality · 75+</h2>'+criteria+'<div class="factor"><b>Employee satisfaction</b><strong>15%</strong><span>We use the employee score on kununu. Reviews can span different teams and locations. A company average may differ from your experience.</span></div><h2>Design factors</h2>'+labels.map((label,i)=>'<div class="factor"><b>'+label+'</b><strong>'+weights[i]+'%</strong></div>').join('')+method)
function employee(a){
 const k=a.review
 const formula=a.included?'85% of '+a.base+' + 15% of '+Math.round(k.score*20)+' = '+a.score+'/100 after rounding.':'The design score carries full weight.'
 const note=!k?'No verified employer match.':(a.included?'':'Fewer than five reviews. ')+k.count+' employee reviews · Checked '+new Date(k.checked+'T12:00Z').toLocaleDateString('en-GB',{timeZone:'Europe/Vienna',day:'numeric',month:'short',year:'numeric'})+'. <a class="example" href="'+k.url+'" target="_blank" rel="noopener noreferrer">Read on kununu</a>'
 return '<section class="employee"><div class="factor"><b>Employee satisfaction</b><strong>'+(k?k.score.toFixed(1)+' / 5':'Unrated')+'</strong><span>'+note+'</span><span>'+formula+'</span></div></section>'
}
function breakdown(a){
 return '<section class="analysis"><h2>Overall score · '+a.score+'/100</h2>'+employee(a)+'<h2>Design score · '+a.base+'/100</h2><p>'+(a.unknown?a.unknown+' points unverified. Missing details can lower the score.':'All six factors have supporting evidence.')+'</p>'+a.parts.map((p,i)=>'<div class="factor"><b>'+p.label+'</b><strong>'+(p.points===null?'Unknown':p.points+' / '+p.weight)+'</strong><meter min="0" max="'+p.weight+'" value="'+(p.points||0)+'"></meter><span>'+(p.note||'No verified details for this factor.')+(i===1&&a.sample?' <a class="example" target="_blank" rel="noopener noreferrer" href="'+a.sample+'">View work</a>':'')+'</span></div>').join('')+method+'</section>'
}
const hourOptions=['','Part-time','Full-time']
const hourButtons=['anyHours','partHours','fullHours'].map(id=>document.getElementById(id))
let hours=''
hourButtons.forEach((button,i)=>button.onclick=()=>{hours=hourOptions[i];render()})
function reset(){hours='';selects.forEach(s=>s.selectedIndex=0);only=quality=false;render()}
home.onclick=reset;filters.onchange=()=>render();hq.onclick=()=>{quality=!quality;render()};saved.onclick=()=>{only=!only;render()}
const more=document.getElementById('more')
const batch=8
let appendNext,observer
more.onclick=()=>appendNext?.()
function render(keep=0){
observer?.disconnect()
more.hidden=true
appendNext=null
displayDate()
saved.innerHTML=icon('mark')+(only?'All jobs':'Saved jobs')+' <span class=count>'+marks.size+'</span>'
hq.setAttribute('aria-checked',quality)
hourButtons.forEach((button,i)=>button.setAttribute('aria-pressed',hours===hourOptions[i]))
list.innerHTML=''
let count=0, shown=0
const pending=[]
jobs.map(row=>({row,a:assess(row,jobs)})).sort((x,y)=>quality?y.a.score-x.a.score:0).forEach(({row,a})=>{
let [title,co,city,type,pay,field,,logo,bg,color,desc,url,weekly,level,levelNote]=row
let good=a.high
let [c,d,seniority]=selects
if(deadlinePassed(url))return
if(seniority.selectedIndex&&!level.split(" / ").includes(seniority.value))return
if(only&&!marks.has(url)||quality&&!good||c.selectedIndex&&city!==c.value||d.selectedIndex&&!(field & (1<<(d.selectedIndex-1)))||hours&&!type.toLowerCase().includes(hours.toLowerCase()))return
count++
pending.push(()=>{
let card=document.createElement('article')
let mark='<div class=logo style="background:'+bg+';color:'+color+'">'+logo+'</div>'
let badge='<span class="badge '+(good?'':'regular')+'">'+(good?icon('star')+'High quality · ':'')+a.score+'/100</span>'
if(fresh.includes(url))badge='<span class="badge" style="background:#baf3da" title="Added in the latest check">New</span>'+badge
const schedule=type.toLowerCase().includes('part-time')?'<span class="weekly">'+(weekly||'Hours not listed')+'</span>':''
let info='<div class=meta><strong>'+co+'</strong>'+[['pin',city],['level',level==='Not specified'?'Level not specified':level],['bag',type],['cash',pay]].map(([k,v])=>v?'<span>'+icon(k)+v+(k==='bag'?schedule:'')+'</span>':'').join('')+'</div>'
if(a.included)info=info.replace('</strong>','</strong><span class="stars" title="Employee satisfaction on kununu">★ '+a.review.score.toFixed(1)+' / 5 · kununu</span>')
card.innerHTML=mark+'<div class=details><div class=line><button class=title>'+title+'</button>'+badge+'</div>'+info+deadlineInfo(url)+(good?'<div class="reason">'+a.reason+'</div>':'')+'</div><button class=save aria-label="Save '+title+'" aria-pressed="'+marks.has(url)+'">'+icon('mark')+'</button>'+icon('arrow')
card.onclick=e=>{
if(e.target.closest('.save')){marks.has(url)?marks.delete(url):marks.add(url);localStorage.formwork=JSON.stringify([...marks]);if(only)render(shown);else{e.target.closest('.save').setAttribute('aria-pressed',marks.has(url));saved.querySelector('.count').textContent=marks.size}return}
show(mark+'<h2>'+title+'</h2>'+info+deadlineInfo(url,true)+(levelNote?'<p class="level-note"><b>Experience</b> · '+levelNote+'</p>':'')+'<p>'+desc+'</p>'+badge+'<a target=_blank rel=noopener href="'+url+'">View listing & apply '+icon('arrow')+'</a>'+breakdown(a))
}
list.append(card)
})
})
appendNext=(limit=batch)=>{
 const end=Math.min(shown+limit,count)
 while(shown<end)pending[shown++]()
 more.hidden=shown>=count
 if(more.hidden)observer?.disconnect()
 else more.textContent='Show more · '+(count-shown)+' remaining'
}
appendNext(Math.max(batch,keep))
if(!more.hidden&&'IntersectionObserver' in window){
 const watch=new IntersectionObserver(entries=>{
 if(observer===watch&&entries.some(e=>e.isIntersecting))appendNext()
 },{rootMargin:'250px 0px'})
 observer=watch
 observer.observe(more)
}
total.textContent=count+(only?' saved job':' open position')+(count===1?'':'s')
if(!count)list.innerHTML='<div class=empty>'+(only&&!marks.size?'Use the bookmark on a job to save it here.':'No positions match these filters.')+'<button class=pill onclick="reset()">Show all jobs</button></div>'
}
render()
const groups=[
 ['Job boards',[
 ['karriere.at','www.karriere.at'],['LinkedIn Jobs','www.linkedin.com/jobs/'],['DER STANDARD Jobs','jobs.derstandard.at'],['Indeed Austria','at.indeed.com'],['StepStone Austria','www.stepstone.at'],['jobs.at','www.jobs.at'],['XING Jobs','www.xing.com/jobs']]],
 ['Design & technology',[
 ['dasauge','dasauge.at'],['designaustria','www.designaustria.at'],['DEVjobs','devjobs.at'],['Dribbble Jobs','dribbble.com/jobs'],['Behance Jobs','www.behance.net/joblist']]],
 ['Creative networks',[
 ['Creative Styria','creative-styria.at'],['Creativ Club Austria','creativclub.at']]],
 ['Agencies & studios',[
 ['Room meets Freiland','roommeetsfreiland.com/jobs/'],['V!MA','www.dievima.at/de/jobs.html'],['LOOP','www.agentur-loop.com/careers'],['dotsandlines','www.dotsandlines.io/en/'],['In The Headroom','www.intheheadroom.com/we-are-hiring/'],['Design Network','www.designnetwork.at/en/jobs'],['ACC','acc.cc/karriere/']]],
 ['Employer career pages',[
 ['JOIN','join.com'],['Personio','www.personio.com']]]
]
document.getElementById('sources').onclick=()=>show('<h2>Where we search</h2><p>Every morning around 08:00 Vienna time, the search looks for design jobs in Vienna and Innsbruck in English and German. These are our regular sources. Access varies, and some listings require a sign-in.</p>'+groups.map(([name,links])=>'<section class="directory"><h3>'+name+'<small>'+links.length+'</small></h3>'+links.map(([site,host])=>'<a class="example" target="_blank" rel="noopener noreferrer" href="https://'+host+'">'+site+icon('arrow')+'</a>').join('')+'</section>').join('')+'<p>We also check companies’ own hiring pages. When a job appears on several sites, we keep one listing and prefer a direct application link.</p><h3>Employee reviews</h3><p><a class="example" target="_blank" rel="noopener noreferrer" href="https://www.kununu.com/at">kununu</a> supplies the employer ratings. Open a job to see the review count, source and scoring details.</p>')
