const feedbackBox=document.getElementById('feedbackBox')
const form=document.getElementById('ideaForm')
const note=document.getElementById('ideaMessage')
const statusText=document.getElementById('sendStatus')
const send=document.getElementById('sendIdea')
const thanks=document.getElementById('thanks')
let requestId=null
for(const trigger of document.querySelectorAll('[data-feedback]')){
 trigger.onclick=()=>{
  if(!thanks.hidden){
   thanks.hidden=true
   form.hidden=false
   form.reset()
   updateDraft()
  }
  feedbackBox.showModal()
  feedbackBox.scrollTop=0
  if(!send.disabled)note.focus()
 }
}
function updateDraft(){
 requestId=null
 statusText.textContent=''
 note.setCustomValidity('')
 document.getElementById('charCount').textContent=note.value.length+' / 1,500'
}
form.oninput=updateDraft
form.onsubmit=async event=>{
 event.preventDefault()
 if(send.disabled)return
 if(!note.value.trim()){
  note.setCustomValidity('Please describe your idea or the problem you found.')
  note.reportValidity()
  return
 }
 const fields=new FormData(form)
 send.disabled=note.disabled=document.getElementById('ideaCategory').disabled=true
 send.textContent='Sending…'
 statusText.textContent=''
 try{
  requestId??=crypto.randomUUID()
  const res=await fetch('/feedback',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({id:requestId,board:document.body.classList.contains('ink')?'illustration':'design',category:fields.get('category'),message:note.value.trim(),website:fields.get('website')}),
   signal:AbortSignal.timeout(15000)})
  if(res.status===429){statusText.textContent='Please wait a minute and try again.';return}
  if(![201,204].includes(res.status))throw Error()
  form.hidden=true
  thanks.hidden=false
  form.reset()
  updateDraft()
  if(feedbackBox.open)document.getElementById('finishIdea').focus()
 }catch{
  statusText.textContent='We couldn’t confirm delivery. Your message is still here. Please try again.'
 }finally{
  send.disabled=note.disabled=document.getElementById('ideaCategory').disabled=false
  send.textContent='Send feedback'
 }
}
