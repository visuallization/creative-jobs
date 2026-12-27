function validQuality(q,pay){
 if(!q||!Array.isArray(q.ratings)||!Array.isArray(q.notes)||q.ratings.length!==5||q.notes.length!==5)return false
 const k=q.kununu
 if(k!==null&&(!k||typeof k.score!=='number'||!(k.score>=1&&k.score<=5)||!Number.isInteger(k.count)||k.count<1||!/^https:\/\/www\.kununu\.com\/at\/[a-zA-Z0-9_-]+\/kommentare$/.test(k.url)||!/^\d{4}-\d{2}-\d{2}$/.test(k.checked)))return false
 if(q.annual!==null&&!(pay&&Number.isInteger(q.annual)&&q.annual>0&&q.annual<10000000))return false
 if(typeof q.sample!=='string'||(q.sample&&(!URL.canParse(q.sample)||!q.sample.startsWith('https://')||/["'<>\s]/.test(q.sample))))return false
 if(q.ratings[1]!==null&&!q.sample)return false
 return q.ratings.every((v,i)=>typeof q.notes[i]==='string'&&q.notes[i].length<700&&!/[<>]/.test(q.notes[i])&&(v===null||(Number.isInteger(v)&&v>=0&&v<=5&&q.notes[i].trim())))
}

function valid(r){
 if(!Array.isArray(r)||r.length!==15)return false
 const [title,company,city,type,pay,field,quality,logo,bg,color,description,url,weekly,level]=r
 const levels=typeof level==="string"?level.split(" / "):[]
 if(!levels.length||!levels.every(l=>["Internship","Junior","Mid-level","Senior","Lead","Not specified"].includes(l))||(levels.includes("Not specified")&&levels.length>1))return false
 if(weekly&&(!/part-time/i.test(type)||weekly.length>80||!/[0-9]/.test(weekly)||!weekly.includes("h/week")))return false
 return r.every((v,i)=>[5,6].includes(i)||typeof v==='string'&&v.length<1800&&!/[<>]/.test(v))&&
 title&&company&&description&&['Vienna','Innsbruck'].includes(city)&&[1,2,3,4,5,6,7].includes(field)&&validQuality(quality,pay)&&
 [bg,color].every(c=>/^(#[0-9a-f]{6}|white|black)$/i.test(c))&&/^https:\/\/[^"'<>\s\\]+$/.test(url)&&URL.canParse(url)
}
const identity=r=>r.slice(0,3).join('|').toLowerCase().replace(/[^a-z0-9äöüß]/g,'')

export function verify({jobs,checked,fresh,revision,deadlines,listingDates}){
 const validDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d&&d<=checked
 if(!listingDates||Object.keys(listingDates).length!==jobs.length)throw Error('Missing or outdated listing dates')
 for(const row of jobs){
  const entry=listingDates[row[11]]
  if(!validDay(entry?.firstSeen)||(entry.posted!==undefined&&!validDay(entry.posted))||
     (entry.precision!==undefined&&(!entry.posted||!['day','week'].includes(entry.precision))))throw Error('Invalid listing date')
 }
 checkDeadlines(jobs,deadlines)
 if(!Number.isInteger(revision)||!/^\d{4}-\d{2}-\d{2}$/.test(checked)||!Array.isArray(jobs)||!jobs.every(valid)||new Set(jobs.map(r=>r[11])).size!==jobs.length||new Set(jobs.map(identity)).size!==jobs.length||!fresh.every(url=>jobs.some(j=>j[11]===url)))throw Error('Check listing fields, dates, duplicates, ratings and fresh URLs')
}

export function verifyComics({jobs,checked,fresh,revision,deadlines}){
 checkDeadlines(jobs,deadlines)
 const fields=['title','client','format','payment','pay','level','scope','details','terms','source','url']
 if(!Number.isInteger(revision)||!/^\d{4}-\d{2}-\d{2}$/.test(checked)||!Array.isArray(jobs)||!Array.isArray(fresh))throw Error('Invalid comics snapshot')
 for(const job of jobs){
  if(job.payBasis&&(!["page","artwork"].includes(job.payBasis.unit)||!Number.isSafeInteger(job.payBasis.count)||job.payBasis.count<1))throw Error("Invalid illustration budget basis")
  if(fields.some(k=>/manga/i.test(job[k])))throw Error('Remove manga listings before publishing')
  if(!['Comics','Illustration'].includes(job.group)||fields.some(k=>typeof job[k]!=='string'||job[k].length>1500||(!job[k].trim()&&!['pay','terms'].includes(k)))||!URL.canParse(job.url)||new URL(job.url).protocol!=='https:')throw Error('Invalid comic project')
 }
 const urls=new Set(jobs.map(j=>j.url))
 if(urls.size!==jobs.length||fresh.some(url=>!urls.has(url)))throw Error('Check comic links')
}

function checkDeadlines(jobs,deadlines={}){
 const urls=new Set(jobs.map(j=>j.url||j[11]))
 if(!deadlines||typeof deadlines!=='object'||Array.isArray(deadlines))throw Error('Invalid deadlines')
 for(const [url,{date,estimated}] of Object.entries(deadlines)){
  if(!urls.has(url)||typeof estimated!=='boolean'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw Error('Invalid application deadline for '+url)
 }
}
