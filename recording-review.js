// All suggestions come from an explicit local history import.
(()=>{
 const service=window.musicServices
 if(!window.music.recordReview||!service)return
 const el=(tag,text)=>{
  const node=document.createElement(tag)
  if(tag==='button')node.type='button'
  if(text)node.textContent=text
  return node
 }
 const trigger=el('button','Review Spotify matches')
 trigger.id='review-recordings'
 document.querySelector('#spotify-album-open').after(trigger)
 const list=document.querySelector('#tracklist')
 const targets=()=>Array.from(list.querySelectorAll('.track-title-play'),b=>b.playTarget).filter(Boolean)
 function update(){trigger.hidden=!service.direct()||!list.querySelector('.track-title-play')?.playTarget?.albumId}
 new MutationObserver(update).observe(list,{childList:true})
 document.addEventListener('musicbook-service-change',update)
 update()
 const dialog=el('dialog')
 dialog.id='recording-review'
 dialog.setAttribute('aria-labelledby','review-heading')
 const header=el('header'),heading=el('h2'),done=el('button','Done'),summary=el('p'),body=el('div')
 heading.id='review-heading'
 summary.setAttribute('role','status')
 header.append(heading,done)
 dialog.append(header,summary,body)
 document.body.append(dialog)
 done.onclick=()=>dialog.close()
 let generation=0
 dialog.onclose=()=>{generation++;body.replaceChildren()}
 function row(t,options,duplicate){
  const section=el('section'),title=el('strong',t.title),details=el('p',t.artist+' · '+t.album)
  section.append(title,details)
  const note=el('small')
  if(duplicate){
   section.append(el('small','Repeated track title. Check the edition before choosing a recording.'))
   return section
  }
  const choices=el('select'),check=el('button','Open in Spotify ↗'),save=el('button','Use recording'),clear=el('button','Remove choice')
  choices.setAttribute('aria-label','Recording for '+t.title)
  choices.add(new Option('Choose a recording',''))
  for(const o of options)choices.add(new Option(o.title+' — '+o.artist+' · '+o.album+' · …'+o.id.slice(-6),o.id))
  const selected=()=>service.reviewed(t)?.split('/').pop()
  function paint(){
   const saved=selected()
   clear.hidden=!saved
   check.disabled=!choices.value
   save.disabled=!choices.value||choices.value===saved
   note.textContent=saved?'Saved on this Mac · …'+saved.slice(-6):'No choice saved'
  }
  choices.value=selected()||''
  choices.onchange=paint
  check.onclick=async()=>{
   try{await window.music.openMusicService('spotify',{type:'track',title:t.title,artist:t.artist,url:'https://open.spotify.com/track/'+choices.value})}
   catch{note.textContent='Could not open this recording in Spotify.'}
  }
  function apply(id){
   try{service.saveReview(t,id);choices.value=id;paint()}
   catch{note.textContent='Could not save this change on this Mac.'}
  }
  save.onclick=()=>apply(choices.value)
  clear.onclick=()=>apply('')
  paint()
  if(options.length)section.append(choices,check,save)
  section.append(clear,note)
  return section
 }
 trigger.onclick=async()=>{
  const items=targets()
  if(!items.length)return
  const request=++generation
  heading.textContent=items[0].album
  summary.textContent='Checking your imported Spotify history…'
  body.replaceChildren()
  dialog.showModal()
  try{
   const results=await window.music.recordReview(items)
   if(request!==generation||!dialog.open)return
   let known=0,missing=0
   const labels=items.map(t=>JSON.stringify([t.title,t.artist]))
   const buttons=list.querySelectorAll('.track-title-play')
   for(const [i,t] of items.entries()){
    const options=results[i]
    const button=buttons[i]
    if(!service.reviewed(t)&&button?.playBinding?.kind==='play'){known++;continue}
    if(!options.length&&!service.reviewed(t)){missing++;continue}
    body.append(row(t,options,labels.indexOf(labels[i])!==labels.lastIndexOf(labels[i])))
   }
   summary.textContent=known+' playable · '+body.childElementCount+' to review · '+missing+' without suggestions. '+
    (body.childElementCount?'Check the version in Spotify before saving. Choices apply to this album on this Mac.':'')+
    (missing?' Use Find in Spotify for missing tracks, or import your history in Settings.':'')
  }catch{if(request===generation)summary.textContent='Could not read your imported history. Close and try again.'}
 }
})()
