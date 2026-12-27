const viennaDay = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Vienna',year:'numeric',month:'2-digit',day:'2-digit'})
function postingAge(entry,detail,today){
 const {posted,firstSeen,precision}=entry
 const date=posted||firstSeen
 const days=Math.max(0,(Date.parse(today)-Date.parse(date))/86400000)
 const weeks=Math.floor(days/7)
 const when=precision==='week'?'about '+weeks+' week'+(weeks===1?'':'s')+' ago':
  days===0?'today':days===1?'yesterday':days+' days ago'
 const label=posted?'Posted':'First seen'
 const note=!posted?'This is when we first listed the job. The employer’s posting date is unknown.':
  precision?'Based on the age shown by the job listing.':new Date(date).toLocaleDateString('en-GB',{timeZone:'UTC',dateStyle:'long'})
 return '<div class="deadline posting-age">'+label+' '+when+'</div>'+(detail?'<div class="estimate">'+note+'</div>':'')
}
function deadlineInfo(url, detail=false, today=viennaDay.format(new Date())){
 const entry=board.deadlines?.[url]
 if(!entry&&board.listingDates?.[url])return postingAge(board.listingDates[url],detail,today)
 if(!entry)return detail?'<div class="deadline">Application deadline not confirmed</div>':''
 const {date,estimated}=entry
 const days=(Date.parse(date)-Date.parse(today))/86400000
 const label=new Date(date).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
 const remaining=days<0?(estimated?'Check availability':'Deadline passed'):days===0?'Closes today':days===1?'1 day left':days+' days left'
 const badge=days>=0&&days<=3?'<b>Closing soon</b>':''
 return '<div class="deadline">'+badge+'<strong>'+remaining+'</strong> · '+(estimated?'Est. ':'')+'<time datetime="'+date+'">'+label+'</time></div>'+
 (detail&&estimated?'<div class="estimate">Estimated from the listing’s countdown. Check the original brief for the exact cutoff.</div>':'')
}
function deadlinePassed(url){
 const entry=board.deadlines?.[url]
 return entry&&!entry.estimated&&entry.date<viennaDay.format(new Date())
}
if(typeof window.setInterval==='function'){
 let currentDay=viennaDay.format(new Date())
 window.setInterval(()=>{
  const day=viennaDay.format(new Date())
  if(day===currentDay)return
  currentDay=day
  render(document.querySelectorAll('#list article').length||8)
  const dialog=document.querySelector('dialog[open] .deadline')
  const link=dialog?.closest('dialog').querySelector('a[href]')
  if(link&&(dialog.querySelector('time')||dialog.classList.contains('posting-age'))){
   dialog.nextElementSibling?.matches('.estimate')&&dialog.nextElementSibling.remove()
   dialog.outerHTML=deadlineInfo(link.href,true)
  }
 },30000)
}
