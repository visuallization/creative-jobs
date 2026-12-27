const viennaDay = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Vienna',year:'numeric',month:'2-digit',day:'2-digit'})
function deadlineInfo(url, detail=false, today=viennaDay.format(new Date())){
 const entry=board.deadlines?.[url]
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
  if(link&&dialog.querySelector('time')){
   dialog.nextElementSibling?.matches('.estimate')&&dialog.nextElementSibling.remove()
   dialog.outerHTML=deadlineInfo(link.href,true)
  }
 },30000)
}
