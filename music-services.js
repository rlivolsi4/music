(()=>{
 const names={spotify:'Spotify',apple:'Apple Music',amazon:'Amazon Music'},$=s=>document.querySelector(s);let service='spotify',personal=false,links={};
 try{const saved=localStorage.getItem('musicbook.music-service');if(Object.hasOwn(names,saved))service=saved;personal=localStorage.getItem('musicbook.spotify-controls')==='on';const savedLinks=JSON.parse(localStorage.getItem('musicbook.service-links')||'{}');if(savedLinks&&typeof savedLinks==='object'&&!Array.isArray(savedLinks))links=savedLinks;}catch{}
 const useControls=()=>!!window.sonicallyEdition?.personal&&!window.sonicallyMacPlayback&&service==='spotify'&&personal,name=()=>names[service],direct=()=>!!window.sonicallyMacPlayback&&service==='spotify',
 label=target=>target&&service==='amazon'?(enrich(target).url?'Open in Amazon Music':'Find in Amazon Music'):useControls()||direct()?'Play on Spotify':window.sonicallyMacPlayback&&service==='apple'?'Play in Apple Music':'Open in '+name(),
 albumLabel=()=>direct()||useControls()?'Play album':'Open in '+name()+' ↗';
 const key=t=>JSON.stringify([service,t.type,t.type==='album'?t.album:t.title,t.artist,t.type==='track'?t.album:'']);
 const memory=window.albumMemory
 let parents=memory.parents(links),remembered={}
 try{
  const saved=JSON.parse(localStorage.getItem('sonically.albumLinks'))
  if(saved&&typeof saved==='object'&&!Array.isArray(saved))remembered=saved
 }catch{}
 function recordFor(t){
  const a=albums.find(a=>a.id===t.albumId)
  return a&&a.album===t.album&&a.artist===t.artist?a:null
 }
 function remember(a,url){
  const next={...remembered}
  const id=memory.identity(service,a)
  if(url)next[id]=url
  else delete next[id]
  localStorage.setItem('sonically.albumLinks',JSON.stringify(next))
  remembered=next
 }
 const reviewedKey=t=>JSON.stringify(['spotify-review',t.albumId,albums.find(a=>a.id===t.albumId)?.catalogAlbumId??null,t.album,t.title,t.artist])
 function reviewed(t){return service==='spotify'&&t.type==='track'&&t.albumId?links[reviewedKey(t)]:undefined}
 function saveReview(t,id){
  if(!direct()||!t.albumId||t.type!=='track'||(id&&!/^[A-Za-z0-9]{22}$/.test(id)))throw Error('Invalid recording')
  const next={...links}
  if(id)next[reviewedKey(t)]='https://open.spotify.com/track/'+id
  else delete next[reviewedKey(t)]
  localStorage.setItem('musicbook.service-links',JSON.stringify(next))
  links=next
  refreshActions()
 }
 const resolving=new Map(),catalogCache=new Map()
 const stored=new Map()
 const ready=window.music.savedDestinations().then(rows=>{
  for(const {record,service,url} of rows){
   if(!stored.has(record))stored.set(record,{})
   stored.get(record)[service]=memory.canonical(service,url)
  }
  if(rows.length)refreshActions(true)
 }).catch(()=>{})
 function catalogKey(a){
  return JSON.stringify([a.id,a.catalogAlbumId,a.album,a.artist,a.tracks?.length])
 }
 function cached(a){
  const id=catalogKey(a)
  if(!catalogCache.has(id)){
   try{catalogCache.set(id,JSON.parse(localStorage.getItem('sonically.links.'+id)))}catch{return null}
  }
  const entry=catalogCache.get(id)
  const urls={...entry?.urls,...stored.get(id)}
  return urls[service]||entry?.until>Date.now()?{...entry,urls}:null
 }
 async function lookup(a,force=false){
  await ready
  const id=catalogKey(a)
  if(resolving.has(id))return resolving.get(id)
  if((!force&&cached(a))||!a.tracks?.length)return Promise.resolve()
  const task=window.music.catalogLinks({id:a.id,catalogAlbumId:a.catalogAlbumId,album:a.album,artist:a.artist,count:a.tracks.length,
   titles:a.tracks.map(t=>t.title),durations:a.tracks.map(t=>t.duration),year:String(a.year),country:new Intl.Locale(navigator.language).region})
   .then(urls=>{
    const merged={...catalogCache.get(id)?.urls,...stored.get(id),...urls}
    stored.set(id,merged)
    const entry={urls:merged,until:Date.now()+86400000}
    catalogCache.set(id,entry)
    try{localStorage.setItem('sonically.links.'+id,JSON.stringify(entry))}catch{}
    if(urls[service])refreshActions(true)
   }).catch(()=>catalogCache.set(id,{urls:{},failed:true,until:Date.now()+60000}))
   .finally(()=>resolving.delete(id))
  resolving.set(id,task)
  return task
 }
 function enrich(t){const target={...t};const album=typeof albums!=='undefined'&&albums.find(a=>a.id===t.albumId);if(album){target.album=target.album||album.album;target.artist=target.artist||album.artist;}
  // A Spotify URL passed by an existing caller is never reused for another service.
  if(target.url){try{const host=new URL(target.url).hostname;if(host!==({spotify:'open.spotify.com',apple:'music.apple.com',amazon:'music.amazon.com'})[service])delete target.url;}catch{delete target.url;}}
  if(!target.url&&album)target.url=albumDestination(service,album,target)||undefined
  const saved=links[key(target)]||reviewed(target);if(typeof saved==='string')target.url=saved
  if(target.type==='album'&&!target.url){
   const a=album&&album.album===target.album&&album.artist===target.artist?album:null
   if(a)target.url=memory.canonical(service,remembered[memory.identity(service,a)])||undefined
   target.url ||= parents.get(key(target))||undefined
   if(a&&!target.url)target.url=memory.canonical(service,cached(a)?.urls?.[service])||undefined
  }
  return target;
 }
 // Group rows rendered in the same turn into bounded, local-only lookups.
 let batch=[]
 function known(t){
  return new Promise(resolve=>{
   if(!batch.length)queueMicrotask(async()=>{
    const rows=batch
    batch=[]
    for(let i=0;i<rows.length;i+=100){
     const group=rows.slice(i,i+100)
     let results=[]
     try{results=await window.music.recordAvailable(group.map(r=>r.item))}catch{}
     group.forEach((row,j)=>row.resolve(results?.[j]===true))
    }
   })
   batch.push({item:{title:t.title,artist:t.artist,album:t.album},resolve})
  })
 }
 function currentMatch(t){
  const state=window.musicSpotify?.getState()
  const item=state?.item
  const clean=v=>String(v||'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase()
  return t.type==='track'&&!state?.lastKnown&&!!item?.uri?.startsWith('mac:com.spotify.client:')&&
   ['title','artist','album'].every(k=>!t[k]||clean(t[k])===clean(item[k]))
 }
 function albumControl(target){
  if(target.type!=='album'||!window.sonicallyMacPlayback)return null
  const state=window.musicSpotify?.getState()
  if(!memory.active(service,target,state))return null
  if(state.capabilities&&!state.capabilities.some(c=>c.id===(state.playing?1:0)&&c.enabled))return null
  return state.playing?'pause':'resume'
 }
 async function action(target,external=false){
  const t=enrich(target)
  if(!external&&useControls())return 'play'
  const transport=!external&&albumControl(t)
  if(transport)return transport
  if(!external&&direct()){
   if(t.url||currentMatch(t))return 'play'
   if(t.type==='track'&&await known(t))return 'play'
  }
  if(!external&&service==='apple'&&window.sonicallyMacPlayback&&t.type==='track')return 'library'
  return t.url?'open':'find'
 }
 function wording(kind,t){
  if(kind==='pause')return 'Pause album'
  if(kind==='resume')return 'Resume album'
  if(kind==='library')return 'Try Music Library'
  if(kind==='play')return t.type==='album'?'Play album':'Play on Spotify'
  return (kind==='find'?'Find in ':'Open in ')+name()
 }
 const symbols={
  pause:'<path fill="currentColor" stroke="none" d="M3 2h4v12H3zM9 2h4v12H9z"/>',
  play:'<path fill="currentColor" stroke="none" d="M3 2L14 8 3 14Z"/>',
  open:'<path d="M3 13 13 3M4 3h9v9"/>',
  find:'<circle cx="6.5" cy="6.5" r="4.75"/><path d="m10 10 4.5 4.5"/>'
 }
 async function bind(b,t,mode='text'){
  const binding={t,mode}
  b.playBinding=binding
  b.setAttribute('data-listen-action','')
  const kind=await action(t,mode==='external')
  if(b.playBinding!==binding)return
  binding.kind=kind
  if(kind==='find'&&t.type==='album'&&t.albumId&&window.music.catalogLinks&&
     (b.id==='home-service'||b.id==='spotify-album-play')){
   const a=recordFor(t)
   if(a)lookup(a)
  }
  const caption=wording(kind,t)
  if(mode==='icon'||mode==='title'){
   b.title=caption+' — '+(t.title||t.album)+' by '+t.artist
   b.setAttribute('aria-label',b.title)
   if(mode==='icon')b.innerHTML='<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(symbols[kind]||symbols.play)+'</svg>'
  }else{
   b.textContent=caption
   if(b.id==='spotify-album-play'||b.id==='spotify-song-play'){
    const other=$('#'+b.id.replace('-play','-open'))
    other.hidden=kind==='find'||kind==='open'
   }
   if(b.id==='spotify-album-play'){
    let hint=$('#album-handoff-hint')
    if(!hint){
     hint=document.createElement('small')
     hint.id='album-handoff-hint'
     hint.textContent='Start the album in Spotify to put it on your turntable.'
     b.parentElement.append(hint)
    }
    hint.hidden=kind!=='find'||!direct()||!t.albumId
    if(hint.hidden)b.removeAttribute('aria-describedby')
    else b.setAttribute('aria-describedby',hint.id)
    $('#spotify-album-change').textContent=direct()?(enrich(t).url?'Change album link…':'Save Spotify album link…'):'Choose link…'
   }
   if(b.id==='home-service'){
    b.classList.toggle('direct-play',kind==='play'||kind==='resume')
    const hint=$('#first-play-help')
    if(hint)hint.hidden=kind!=='find'||!direct()
   }
  }
 }
 function refreshActions(albumOnly=false){
  for(const b of document.querySelectorAll('[data-listen-action]')){
   const binding=b.playBinding
   if(binding&&(!albumOnly||binding.t.type==='album'))bind(b,binding.t,binding.mode)
  }
 }
 function handoff(t){
  if(!window.sonicallyMacPlayback||t.type!=='album')return null
  const a=recordFor(t)
  if(!a)return null
  return {service,target:t,previous:listeningState.current,until:Date.now()+300000,
   before:window.musicSpotify?.getState()?.item?.uri,identity:memory.identity(service,a),learn:learnAlbums.checked&&!enrich(t).url}
 }
 async function open(target){
  const t=enrich(target)
  const request=handoff(t)
  albumRequest=request
  try{const result=await window.music.openMusicService(service,t);
  if(request&&request.service!==service)return
  if(result.search)toast('Opened '+name()+' search. Choose the matching album or song.');}catch(e){if(albumRequest===request)albumRequest=null;toast(window.musicFeedback.message(e));}}
 function reflect(){const controls=useControls();$('#music-service').value=service;if($('#music-personal-spotify'))$('#music-personal-spotify').checked=personal;if($('#personal-spotify-settings'))$('#personal-spotify-settings').hidden=!controls;
  for(const id of ['spotify-album-play','spotify-song-play','room-play-album']){const b=$('#'+id);if(b)b.textContent=id==='spotify-song-play'?label():albumLabel();}
  for(const id of ['spotify-album-open','spotify-song-open'])$('#'+id).textContent='Open in '+name()+' ↗';
  for(const id of ['spotify-album-change','spotify-song-change'])$('#'+id).textContent=controls?'Change recording…':'Choose link…';
  for(const group of document.querySelectorAll('.spotify-album-actions')){group.setAttribute('aria-label','Listen with '+name());const summary=group.querySelector('summary');if(summary)summary.setAttribute('aria-label','More '+name()+' options');}
  refreshActions()
 }
 function save(){albumRequest=null;pending=null;try{localStorage.setItem('musicbook.music-service',service);localStorage.setItem('musicbook.spotify-controls',personal?'on':'off');$('#music-service-status').textContent='Saved on this Mac. Playback stays in '+name()+'.';}catch{$('#music-service-status').textContent='Applied for this session.';}reflect();document.dispatchEvent(new CustomEvent('musicbook-service-change'));}
 $('#music-service').onchange=e=>{service=e.target.value;save();};if($('#music-personal-spotify'))$('#music-personal-spotify').onchange=e=>{personal=e.target.checked;save();};
 const dialog=document.createElement('dialog');dialog.className='release-dialog';dialog.setAttribute('aria-labelledby','music-link-title');dialog.innerHTML='<form method="dialog"><div class="sheet-top"><h2 id="music-link-title">Choose link</h2><button type="button" id="music-link-close" aria-label="Close link settings">✕</button></div><div class="release-body"><p id="music-link-description"></p><label for="music-link-url">Album or song link</label><input id="music-link-url" type="url" maxlength="2000" placeholder="Paste a shared album or song link"><p>Leave blank to use search. Saved links stay on this Mac.</p><p id="music-link-error" role="alert"></p></div><footer class="sheet-footer"><button type="button" id="music-link-search">Search service ↗</button><button type="submit" class="primary">Save link</button></footer></form>';document.body.append(dialog);let editing=null,editingService=null;
 let pending=null,playing=false,lastSeen='',learning=false
 const albumOption=document.createElement('div')
 albumOption.innerHTML='<label class="appearance-surprises"><span><strong>Remember album links</strong><small>After Find, save a matching album link on this Mac if the player shares one. A song link alone can’t replay an album.</small></span><input type="checkbox" role="switch"></label><button type="button">Clear remembered albums</button>'
 document.querySelector('.settings-music').append(albumOption)
 const scan=document.createElement('button'),report=document.createElement('small')
 scan.type='button'
 scan.textContent='Match cabinet with MusicBrainz'
 report.setAttribute('role','status')
 albumOption.append(scan,report)
 let scanning=false
 scan.onclick=async()=>{
  if(scanning){scanning=false;scan.disabled=true;return}
  scanning=true
  scan.textContent='Stop matching'
  const records=albums.filter(a=>a.tracks?.length)
  let checked=0,matched=0,failed=0
  const provider=service,label=name()
  try{
   for(const a of records){
    if(!scanning)break
    report.textContent='Checking '+(checked+1)+' of '+records.length+'…'
    await lookup(a,!cached(a)?.urls?.[provider])
    const entry=cached(a)
    if(entry?.urls?.[provider])matched++
    if(entry?.failed)failed++
    checked++
    if(failed>=5&&failed===checked)break
   }
  }finally{
   report.textContent=matched+' '+label+' matches in '+checked+' records checked. '+(failed?failed+' unavailable. Try again later.':'')
   scanning=false;scan.disabled=false;scan.textContent='Match cabinet with MusicBrainz'
  }
 }
 const learnAlbums=albumOption.querySelector('input')
 learnAlbums.checked=localStorage.getItem('sonically.rememberAlbums')==='on'
 learnAlbums.onchange=()=>localStorage.setItem('sonically.rememberAlbums',learnAlbums.checked?'on':'off')
 albumOption.querySelector('button').onclick=()=>{
  if(!confirm('Clear remembered album links for all services? Manually saved links will stay.'))return
  albumRequest=null
  localStorage.removeItem('sonically.albumLinks')
  remembered={}
  refreshActions(true)
  toast('Remembered albums cleared.')
 }
 const learnOption=document.createElement('div')
 learnOption.innerHTML='<label class="appearance-surprises"><span><strong>Remember Spotify tracks as I listen</strong><small>Save songs on this Mac for one-click playback.</small></span><input type="checkbox" role="switch" id="learn-tracks"></label><button type="button">Clear learned matches</button>'
 document.querySelector('.settings-music').append(learnOption)
 function updatePlaybackChoice(){
  albumOption.hidden=!window.sonicallyMacPlayback
  learnOption.hidden=!window.music.recordLearn||service!=='spotify'
  if(!window.sonicallyMacPlayback)return
  $('#music-service-status').textContent=service==='spotify'?'Play starts a saved match. Find opens Spotify search so you can choose the recording.':service==='apple'?'Play matching songs in your Music library. Other selections open in Apple Music.':'Open albums and songs in Amazon Music.'
 }
 document.addEventListener('musicbook-service-change',updatePlaybackChoice)
 document.addEventListener('DOMContentLoaded',updatePlaybackChoice)
 updatePlaybackChoice()
 const learn=learnOption.querySelector('input')
 learn.checked=localStorage.getItem('sonically.learn')==='on'
 const syncLearning=()=>window.music.recordLearning?.(learn.checked&&service==='spotify')
 syncLearning()
 document.addEventListener('musicbook-service-change',syncLearning)
 learn.onchange=()=>{pending=null;syncLearning();localStorage.setItem('sonically.learn',learn.checked?'on':'off');lastSeen='';if(learn.checked)observe(window.musicSpotify?.getState())}
 learnOption.querySelector('button').onclick=async()=>{
  if(!confirm('Clear learned Spotify matches? Saved links and imported history will stay intact.'))return
  pending=null;await window.music.recordForget();refreshActions();$('#music-service-status').textContent='Learned matches cleared.'
 }
 async function observe(state){
  const item=state?.item
  if(!state?.playing||state.lastKnown||!item?.uri?.startsWith('mac:com.spotify.client:')||learning)return
  if(pending&&Date.now()>pending.until)pending=null
  if(!learn.checked||service!=='spotify')return
  const sameSong=target=>['title','artist','album'].every(k=>!target[k]||target[k].trim().toLowerCase()===item[k]?.trim().toLowerCase())
  const signature=JSON.stringify([item.title,item.artist,item.album])
  if(signature===lastSeen)return
  lastSeen=signature;learning=true
  try{
   const expected={title:item.title,artist:item.artist,album:item.album}
   const ok=await window.music.recordLearn(expected)
   if(ok)refreshActions()
   if(ok&&pending&&(sameSong(pending.target))){
    pending=null;toast('Spotify recording remembered.')
   }
   if(!ok&&learn.checked&&service==='spotify'){$('#music-service-status').textContent='Could not remember this recording. Check Automation access in System Settings.'}
  }finally{learning=false}
 }
 let albumRequest=null,previousTransport='',previousTrack=''
 function followAlbum(state){
  if(!albumRequest)return
  const request=albumRequest
  const {target,until,previous}=request
  if(Date.now()>until||request.service!==service||previous!==listeningState.current){albumRequest=null;return}
  if(!state?.playing||!memory.active(service,target,state))return
  albumRequest=null
  const a=recordFor(target)
  if(!a||memory.identity(service,a)!==request.identity)return
  if(request.learn&&learnAlbums.checked&&!enrich(target).url){
   const url=memory.observed(request,state,Date.now())
   if(url){
    try{remember(a,url);refreshActions(true);toast(name()+' album link remembered.')}
    catch{toast('Could not save this album link.')}
   }
  }
  if(previous===target.albumId)return
  changeListening(target.albumId,'current').then(()=>{
   if($('#editor').open)renderAlbumQueue()
  }).catch(()=>toast('Playback started. Could not update the turntable.'))
 }

 document.addEventListener('musicbook-playback',e=>{
  const state=e.detail
  const track=state?.lastKnown?'':state?.item?.uri||''
  followAlbum(state)
  const transport=JSON.stringify([state?.playing,state?.item?.album,state?.item?.artist,state?.lastKnown])
  if(previousTrack!==track){
   previousTrack=track
   if(window.sonicallyMacPlayback)refreshActions(!direct())
  }else if(window.sonicallyMacPlayback&&transport!==previousTransport)refreshActions(true)
  previousTransport=transport
  observe(state)
 })
 async function play(target){
  if(playing)return
  if(target.type==='album')await ready
  if(target.type==='album'&&target.albumId&&!albumControl(target)&&!enrich(target).url){
   const a=recordFor(target),provider=service
   if(a&&a.tracks?.length&&window.music.catalogLinks&&!cached(a)){
    playing=true
    const timer=setTimeout(()=>toast('Checking MusicBrainz…'),500)
    try{await lookup(a)}finally{clearTimeout(timer);playing=false}
    if(service!==provider||!recordFor(target))return
   }
  }
  pending=null
  albumRequest=null
  const transport=albumControl(target)
  if(transport==='pause')return window.musicSpotify.control('pause')
  if(!transport&&!direct()&&!(service==='apple'&&target.type==='track'&&window.sonicallyMacPlayback))return open(target)
  const request=handoff(target)
  albumRequest=request
  if(transport==='resume'){if(request){request.until=Date.now()+5000;request.learn=false}return window.musicSpotify.control('play')}
  const t=enrich(target),provider=service
  if(direct()&&t.type==='track'&&t.album&&!reviewed(t))t.albumUrl=enrich({type:'album',album:t.album,artist:albums.find(a=>a.id===t.albumId)?.artist||t.artist,albumId:t.albumId}).url
  playing=true
  const wait=setTimeout(()=>toast('Waiting for '+name()+'…'),500)
  try{
   t.checkCurrent=provider==='spotify'&&currentMatch(t)
   const status=request&&!t.url?'missing':await window.music.recordPlay(provider,t)
   if(provider!==service)return
   clearTimeout(wait)
   if(status==='sent'||status==='played'){if(request)request.until=Date.now()+10000;setTimeout(()=>window.musicSpotify.refresh(true),350);return}
   if(status!=='missing'&&albumRequest===request)albumRequest=null
   if(status==='denied'){toast('Allow Sonically to control '+name()+' in System Settings → Privacy & Security → Automation.');return}
   if(provider==='apple')return await open(target)
   if(status==='busy')return
   if(status!=='missing'){
    const a=t.type==='album'&&t.albumId&&recordFor(t)
    if(a&&t.url&&cached(a)?.urls?.spotify===t.url){
     toast('Checking the saved album link…')
     await lookup(a,true)
     if(provider!==service)return
     if(enrich(target).url!==t.url){toast('Album link updated. Press Play to retry.');return}
    }
    toast('Could not confirm playback. Check Spotify and try again.');return
   }
   // No matching recording. Go straight to search and remember only the requested song.
   const query={...t}
   delete query.url
   if(learn.checked&&t.type==='track'){pending={target:query,until:Date.now()+300000};lastSeen=''}
   try{
    const result=await window.music.recordSearch(query)
    if(!result?.application&&albumRequest===request)albumRequest=null
    toast(t.type==='track'?(learn.checked?'Play the matching song in Spotify once to remember it here.':'Select the song in Spotify.'):result?.application?'Press Play on the album in Spotify. Sonically will return automatically.':'Open the album and press Play in Spotify.')
   }catch{albumRequest=null;pending=null;toast('Could not open Spotify. Check that it’s installed.')}
  }catch{albumRequest=null;toast('Could not start playback. Try opening the music app.')}
  finally{clearTimeout(wait);playing=false}
 }
 function edit(target){editing=enrich(target);editingService=service;$('#music-link-title').textContent='Choose '+name()+' link';$('#music-link-description').textContent=(target.title||target.album)+' — '+target.artist;$('#music-link-url').value=editing.url||'';$('#music-link-error').textContent='';dialog.showModal();$('#music-link-url').focus();}
 $('#music-link-close').onclick=()=>dialog.close();$('#music-link-search').onclick=()=>{if(editing&&editingService===service){const t={...editing};delete t.url;window.music.openMusicService(service,t).catch(e=>$('#music-link-error').textContent=window.musicFeedback.message(e));}};
 dialog.querySelector('form').onsubmit=async e=>{e.preventDefault();if(!editing||editingService!==service){dialog.close();return;}const value=$('#music-link-url').value.trim();try{if(value)await window.music.musicServiceLink(service,{...editing,url:value});const next={...links};if(value)next[key(editing)]=value;else delete next[key(editing)];localStorage.setItem('musicbook.service-links',JSON.stringify(next));links=next;parents=memory.parents(links);if(editing.type==='album'&&recordFor(editing))remember(recordFor(editing),'');refreshActions();dialog.close();toast(value?'Link saved.':'Saved link removed.');}catch(e){$('#music-link-error').textContent=window.musicFeedback.message(e);}};
 window.musicServices={reviewed,saveReview,bind,action,wording,open,edit,name,label,useControls,reflect,play,direct,albumLabel};reflect();
})();
