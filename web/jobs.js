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
 const payNote=pay===null?'No comparable full-time salary or too few peers.':money(annual)+' annual starting figure vs '+money(median)+' median across '+peers.length+' '+(ux?'UX':'graphic design and illustration')+' openings on Formwork.'
 const levels=[...ratings],evidence=[...notes]
 levels.splice(2,0,pay);evidence.splice(2,0,payNote)
 const parts=levels.map((n,i)=>({points:n===null?null:n*weights[i]/5,note:evidence[i],weight:weights[i],label:labels[i]}))
 const score=parts.reduce((sum,p)=>sum+(p.points||0),0)
 const unknown=parts.filter(p=>p.points===null).reduce((sum,p)=>sum+p.weight,0)
 const top=parts.filter(p=>p.points!==null&&p.label!==labels[2]).sort((a,b)=>b.points/b.weight-a.points/a.weight||b.weight-a.weight)[0]
 return {parts,score,unknown,sample,high:score>=75,reason:top?.note||''}
}
const [home,filters,saved,total,list,modal,content]=["home","filters","saved","total","list","modal","content"].map(id=>document.getElementById(id))
const {jobs,checked,fresh}=board
function displayDate(){
document.querySelector(".row small").textContent="Checked "+new Date(checked+"T12:00Z").toLocaleDateString("en-GB",{timeZone:"Europe/Vienna",day:"numeric",month:"short",year:"numeric"})
}
const paths={pin:'M20 10Q20 15 12 22Q4 15 4 10A8 8 0 1 1 20 10M15 10a3 3 0 1 0-6 0a3 3 0 1 0 6 0',pen:'M4 20l2-6L18 2l4 4L10 18zM15 5l4 4M6 14l4 4',bag:'M2 7h20v14H2zM8 7V3h8v4M7 7v14M17 7v14',down:'M6 9l6 6 6-6',mark:'M5 3h14v18l-7-5-7 5z',info:'M22 12a10 10 0 1 0-20 0a10 10 0 1 0 20 0M12 11v5m0-9v.4',star:'M10 3Q10 12 2 13Q10 14 10 22Q11 14 19 13Q11 12 10 3M19 2v6m-3-3h6',cash:'M2 5h20v14H2zM15 12a3 3 0 1 0-6 0a3 3 0 1 0 6 0M5 12h.2M19 12h-.2',arrow:'M5 19L19 5M6 5h13v13'}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>'
let marks=new Set(JSON.parse(localStorage.formwork||'[]')),only=false,quality=false
if(marks.delete('https://www.karriere.at/jobs/10038234')){marks.add('https://www.veritas.at/offene-stellen');localStorage.formwork=JSON.stringify([...marks])}
filters.innerHTML=[['pin','All cities','Vienna','Innsbruck'],['pen','All disciplines','Graphic design','Illustration','UX design'],['bag','All job types','Full-time','Part-time']].map(([i,...a])=>'<label>'+icon(i)+'<select aria-label="'+a[0]+'">'+a.map(v=>'<option>'+v+'</option>').join('')+'</select>'+icon('down')+'</label>').join('')+'<div class=quality><button id=hq role=switch><span class=track></span>'+icon('star')+'High quality</button><button id=why aria-label="Quality criteria">'+icon('info')+'</button></div>'
const hq=document.getElementById("hq"),why=document.getElementById("why")
const selects=[...document.querySelectorAll('select')]
function show(html){content.innerHTML=html;modal.showModal();modal.scrollTop=0}
const criteria='<p>High quality starts at <b>75 out of 100</b>. Each factor gets 0–5, scaled to its weight. Unverified factors earn no points. A low total can reflect limited evidence.</p>'
const method='<details><summary>How the scores work</summary>'+criteria+'<p>Editorial ratings range from limited scope (1) to strong evidence (5). We look for creative decisions you own, relevant design work with a clear rationale, varied briefs, flexible conditions and concrete learning support. A company’s past work illustrates its design practice. Your assignment may differ.</p><p>Pay compares advertised gross starting figures within UX or graphic design and illustration. We use full-time equivalents, the lower end of ranges and an estimated 14 payments for monthly salaries. Internships and unclear part-time rates are excluded. This small sample mixes experience levels.</p><p>Below 85% of the median earns 4 points. At 85%, 95%, 105% and 115%, the score rises to 8, 12, 16 and 20. At least three figures are required.</p></details>'
why.onclick=()=>show('<h2>High quality · 75+</h2>'+criteria+labels.map((label,i)=>'<div class="factor"><b>'+label+'</b><strong>'+weights[i]+'%</strong></div>').join('')+method)
function breakdown(a){
 return '<section class="analysis"><h2>Design score · '+a.score+'/100</h2><p>'+(a.unknown?a.unknown+' points unverified. Missing details can lower the score.':'All six factors have supporting evidence.')+'</p>'+a.parts.map((p,i)=>'<div class="factor"><b>'+p.label+'</b><strong>'+(p.points===null?'Unknown':p.points+' / '+p.weight)+'</strong><meter min="0" max="'+p.weight+'" value="'+(p.points||0)+'"></meter><span>'+(p.note||'No verified details for this factor.')+(i===1&&a.sample?' <a class="example" target="_blank" rel="noopener noreferrer" href="'+a.sample+'">View work</a>':'')+'</span></div>').join('')+method+'</section>'
}
function reset(){selects.forEach(s=>s.selectedIndex=0);only=quality=false;render()}
home.onclick=reset;filters.onchange=render;hq.onclick=()=>{quality=!quality;render()};saved.onclick=()=>{only=!only;render()}
function render(){
displayDate()
saved.innerHTML=icon('mark')+(only?'All jobs':'Saved jobs')+' <span class=count>'+marks.size+'</span>'
hq.setAttribute('aria-checked',quality)
list.innerHTML=''
let count=0
jobs.map(row=>({row,a:assess(row,jobs)})).sort((x,y)=>quality?y.a.score-x.a.score:0).forEach(({row,a})=>{
let [title,co,city,type,pay,field,,logo,bg,color,desc,url]=row
let good=a.high
let [c,d,t]=selects
if(only&&!marks.has(url)||quality&&!good||c.selectedIndex&&city!==c.value||d.selectedIndex&&!(field & (1<<(d.selectedIndex-1)))||t.selectedIndex&&!type.includes(t.value))return
count++
let card=document.createElement('article')
let mark='<div class=logo style="background:'+bg+';color:'+color+'">'+logo+'</div>'
let badge='<span class="badge '+(good?'':'regular')+'">'+(good?icon('star')+'High quality · ':'')+a.score+'/100</span>'
if(fresh.includes(url))badge='<span class="badge" style="background:#baf3da" title="Added in the latest check">New</span>'+badge
let info='<div class=meta><strong>'+co+'</strong>'+[['pin',city],['bag',type],['cash',pay]].map(([k,v])=>v?'<span>'+icon(k)+v+'</span>':'').join('')+'</div>'
card.innerHTML=mark+'<div class=details><div class=line><button class=title>'+title+'</button>'+badge+'</div>'+info+(good?'<div class="reason">'+a.reason+'</div>':'')+'</div><button class=save aria-label="Save '+title+'" aria-pressed="'+marks.has(url)+'">'+icon('mark')+'</button>'+icon('arrow')
card.onclick=e=>{
if(e.target.closest('.save')){marks.has(url)?marks.delete(url):marks.add(url);localStorage.formwork=JSON.stringify([...marks]);render();return}
show(mark+'<h2>'+title+'</h2>'+info+'<p>'+desc+'</p>'+badge+'<a target=_blank rel=noopener href="'+url+'">View listing & apply '+icon('arrow')+'</a>'+breakdown(a))
}
list.append(card)
})
total.textContent=count+(only?' saved job':' open position')+(count===1?'':'s')
if(!count)list.innerHTML='<div class=empty>'+(only&&!marks.size?'Use the bookmark on a job to save it here.':'No positions match these filters.')+'<button class=pill onclick="reset()">Show all jobs</button></div>'
}
render()
