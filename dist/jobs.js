const [home,filters,saved,total,list,modal,content]=["home","filters","saved","total","list","modal","content"].map(id=>document.getElementById(id))
const jobs=[
['Digital Brand Designer','LOOP','Vienna','Full-time','€45,000+ / year',1,1,'LOOP','#181818','white','Build brand identities, campaigns and digital content from initial concept through production. Hybrid work with daily choice of office or home. The salary is the Austrian full-time starting rate.','https://apply.workable.com/followloop/j/4EC762E3DA'],
['Graphic Designer','Innsbruck Tourismus','Innsbruck','Part-time','€2,600+ / month (FTE)',1,1,'INNS’','#ed223d','white','Design print, digital and spatial graphics and coordinate with print partners. Starting January 2027, at least 32 hours per week. The minimum shown is for 40 hours and is prorated for part-time work.','https://www.innsbruck-tourismus.at/jobs/offene-stellen/102-grafikerin.html'],
['Medical Illustrator','medudoc','Vienna','Full-time','€2,420+ / month',2,1,'m⁺','#c5eee7','#005655','Illustrate medical procedures for patient education videos. Remote or hybrid in Vienna. German B2 and conversational English required. The first-year career starter minimum is €2,420, with €2,547 at the standard entry level.','https://medudoc.com/en/company/careers/illustrator/'],
['Graphic & Motion Designer','COMM AG','Innsbruck','Full-time / Part-time','€33,500–42,000 / year',1,0,'C.','#e0d8ff','black','Create brand identities, animations, campaigns and architectural floor plan visuals. Junior and senior applications welcome. The team uses generative AI. Confirm the salary basis for your hours.','https://at.linkedin.com/jobs/view/grafik-motion-designer-in-m-w-d-at-comm-ag-4501664324'],
['Motion Graphic Designer','Touché Videoagentur','Vienna','Full-time / Part-time','€2,496.39+ / month (FTE)',3,1,'T!','#ffd768','black','Design and animate typography, illustrations, icons and infographics for video. This motion role includes illustration. Work 25–40 hours per week. Full-time minimums at five years of experience are €2,496.39 or €3,006.02 depending on classification.','https://touchevideoagentur.com/jobs/'],
['Graphic Design & Artwork Specialist','MAM Baby','Vienna','Full-time / Part-time','€3,491.99+ / month (FTE)',1,0,'MAM','#e0edff','#1956af','Manage international artwork, layouts and local market adaptations. Requires experience with graphic design or artwork management, InDesign and Illustrator. Home office available. Minimum based on 40 hours and the stated experience classification.','https://www.karriere.at/jobs/10042477'],
['Graphic Designer – Print Production','Bernsteiner','Vienna','','',1,0,'B','#faaf8f','black','Prepare finished artwork and production files for agency clients. Apply with your CV and work samples. Confirm hours and compensation with the studio.','https://bernsteiner.at/jobs/']
]
const paths={pin:'M20 10Q20 15 12 22Q4 15 4 10A8 8 0 1 1 20 10M15 10a3 3 0 1 0-6 0a3 3 0 1 0 6 0',pen:'M4 20l2-6L18 2l4 4L10 18zM15 5l4 4M6 14l4 4',bag:'M2 7h20v14H2zM8 7V3h8v4M7 7v14M17 7v14',down:'M6 9l6 6 6-6',mark:'M5 3h14v18l-7-5-7 5z',info:'M22 12a10 10 0 1 0-20 0a10 10 0 1 0 20 0M12 11v5m0-9v.4',star:'M10 3Q10 12 2 13Q10 14 10 22Q11 14 19 13Q11 12 10 3M19 2v6m-3-3h6',cash:'M2 5h20v14H2zM15 12a3 3 0 1 0-6 0a3 3 0 1 0 6 0M5 12h.2M19 12h-.2',arrow:'M5 19L19 5M6 5h13v13'}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>'
let marks=new Set(JSON.parse(localStorage.formwork||'[]')),only=false,quality=false
filters.innerHTML=[['pin','All cities','Vienna','Innsbruck'],['pen','All disciplines','Graphic design','Illustration'],['bag','All job types','Full-time','Part-time']].map(([i,...a])=>'<label>'+icon(i)+'<select aria-label="'+a[0]+'">'+a.map(v=>'<option>'+v+'</option>').join('')+'</select>'+icon('down')+'</label>').join('')+'<div class=quality><button id=hq role=switch><span class=track></span>'+icon('star')+'High quality</button><button id=why aria-label="Quality criteria">'+icon('info')+'</button></div>'
const hq=document.getElementById("hq"),why=document.getElementById("why")
const selects=[...document.querySelectorAll('select')]
function show(html){content.innerHTML=html;modal.showModal()}
why.onclick=()=>show('<h2>High quality</h2><p>We highlight listings on the employer’s own careers page or application system with a salary figure, a clear work schedule or employment type, and specific creative responsibilities.</p><p>This rates the information available in the posting. Workplace culture and pay competitiveness are outside the rating. FTE means full-time equivalent.</p>')
function reset(){selects.forEach(s=>s.selectedIndex=0);only=quality=false;render()}
home.onclick=reset;filters.onchange=render;hq.onclick=()=>{quality=!quality;render()};saved.onclick=()=>{only=!only;render()}
function render(){
saved.innerHTML=icon('mark')+(only?'All jobs':'Saved jobs')+' <span class=count>'+marks.size+'</span>'
hq.setAttribute('aria-checked',quality)
list.innerHTML=''
let count=0
jobs.forEach(([title,co,city,type,pay,field,good,logo,bg,color,desc,url])=>{
let [c,d,t]=selects
if(only&&!marks.has(url)||quality&&!good||c.selectedIndex&&city!==c.value||d.selectedIndex&&!(field&d.selectedIndex)||t.selectedIndex&&!type.includes(t.value))return
count++
let card=document.createElement('article')
let mark='<div class=logo style="background:'+bg+';color:'+color+'">'+logo+'</div>'
let badge=good?'<span class=badge>'+icon('star')+'High quality</span>':''
let info='<div class=meta><strong>'+co+'</strong>'+[['pin',city],['bag',type],['cash',pay]].map(([k,v])=>v?'<span>'+icon(k)+v+'</span>':'').join('')+'</div>'
card.innerHTML=mark+'<div class=details><div class=line><button class=title>'+title+'</button>'+badge+'</div>'+info+'</div><button class=save aria-label="Save '+title+'" aria-pressed="'+marks.has(url)+'">'+icon('mark')+'</button>'+icon('arrow')
card.onclick=e=>{
if(e.target.closest('.save')){marks.has(url)?marks.delete(url):marks.add(url);localStorage.formwork=JSON.stringify([...marks]);render();return}
show(mark+'<h2>'+title+'</h2>'+info+'<p>'+desc+'</p>'+badge+'<a target=_blank rel=noopener href="'+url+'">View listing & apply '+icon('arrow')+'</a>')
}
list.append(card)
})
total.textContent=count+(only?' saved job':' open position')+(count===1?'':'s')
if(!count)list.innerHTML='<div class=empty>'+(only&&!marks.size?'Use the bookmark on a job to save it here.':'No positions match these filters.')+'<button class=pill onclick="reset()">Show all jobs</button></div>'
}
render()
