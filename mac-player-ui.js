// Service-neutral local playback. No Spotify API, OAuth or credential storage.
(()=>{
 const $=s=>document.querySelector(s),bar=$('#spotify-player');let state={connected:true,source:'mac',playing:false,item:null},busy=false,flight=null,nextPoll=0,failures=0,generation=0;
 window.sonicallyMacPlayback=true;window.musicServices.reflect();
 const text=(node,value)=>{if(node&&node.textContent!==value)node.textContent=value;};
 function paint(){if(bar.hidden)bar.hidden=false;if(!document.body.classList.contains('has-spotify-player'))document.body.classList.add('has-spotify-player');text($('#spotify-now-title'),state.item?.title||'Play music in your music app');text($('#spotify-now-artist'),state.item?.artist||'Following music on this Mac');window.musicPlayerIcons.set($('#spotify-toggle'),state.playing?'pause':'play');const toggle=$('#spotify-toggle'),label=state.playing?'Pause playback':'Resume playback';if(toggle.getAttribute('aria-label')!==label)toggle.setAttribute('aria-label',label);for(const [id,command]of [['spotify-toggle',state.playing?1:0],['spotify-next',4],['spotify-previous',5]]){const disabled=!state.item||!!(state.capabilities&&!state.capabilities.some(c=>c.id===command&&c.enabled));if($('#'+id).disabled!==disabled)$('#'+id).disabled=disabled;}document.dispatchEvent(new CustomEvent('musicbook-playback',{detail:{...state,busy}}));}
 async function refresh(force=false){if(document.hidden||busy)return;if(flight)return flight;if(!force&&Date.now()<nextPoll)return;const revision=generation;flight=(async()=>{try{const incoming=await window.music.macPlaybackCurrent();if(revision!==generation)return;state=window.musicPlaybackContext.merge(state,incoming);failures=0;nextPoll=Date.now()+750;text($('#spotify-player-message'),incoming.notice||'');paint();}catch(e){if(revision!==generation)return;failures++;nextPoll=Date.now()+Math.min(30000,2000*2**Math.min(failures,4));text($('#spotify-player-message'),window.musicFeedback.message(e));}finally{flight=null;}})();return flight;}
 async function control(action,value){if(busy)return;generation++;busy=true;paint();try{await window.music.macPlaybackControl(action,value);text($('#spotify-player-message'),'');if(action==='seek'){state={...state,progress:value,receivedAt:Date.now()};}else if(action==='play'||action==='pause'){state={...state,progress:Math.min(state.item?.duration||0,(state.progress||0)+(state.playing?Math.max(0,Date.now()-(state.receivedAt||Date.now())):0)),playing:action==='play',receivedAt:Date.now()};}setTimeout(()=>refresh(true),500);}catch(e){text($('#spotify-player-message'),window.musicFeedback.message(e));}finally{busy=false;paint();}}
 const open=target=>window.musicServices.open(target),play=(target,choose=false)=>choose?window.musicServices.edit(target):window.musicServices.play(target);
 const albumTarget=()=>({type:'album',albumId:editing,album:form.elements.album.value.trim(),artist:form.elements.artist.value.trim()});
 const songTarget=()=>({type:'track',albumId:Number(songForm.elements.albumId.value)||null,title:songForm.elements.title.value.trim(),album:songForm.elements.albumTitle.value.trim(),artist:songForm.elements.artist.value.trim()});
 for(const prefix of ['album','song']){const target=prefix==='album'?albumTarget:songTarget;
  const editor=$('#'+(prefix==='album'?'editor':'song-editor'));
  const update=()=>{
   if(!editor.open)return;
   const item=target();
   window.musicServices.bind($('#spotify-'+prefix+'-play'),item);
   window.musicServices.bind($('#spotify-'+prefix+'-open'),item,'external');
  };
  editor.addEventListener('change',e=>{if(['album','title','artist','albumTitle','albumId'].includes(e.target.name))update()});
  new MutationObserver(update).observe(editor,{attributes:true,attributeFilter:['open']});
  $('#spotify-'+prefix+'-play').onclick=()=>play(target());$('#spotify-'+prefix+'-open').onclick=()=>open(target());$('#spotify-'+prefix+'-change').onclick=()=>window.musicServices.edit(target());}
 $('#spotify-toggle').onclick=()=>control(state.playing?'pause':'play');$('#spotify-next').onclick=()=>control('next');$('#spotify-previous').onclick=()=>control('previous');$('#spotify-refresh').onclick=()=>refresh(true);
 window.musicSpotify={play,open,control,refresh,getState:()=>({...state,busy}),seek:position=>control('seek',position)};
 const note=document.createElement('p');note.className='field-hint';note.textContent='The player follows supported music apps on this Mac. Browser videos are ignored; no streaming-service sign-in is needed.';$('#music-service-status').after(note);
 document.addEventListener('musicbook-service-change',()=>window.musicServices.reflect());document.addEventListener('musicbook-listening-open',()=>refresh(true));let pollTimer;
 function followVisibility(){
  clearInterval(pollTimer);
  if(document.hidden)return;
  refresh(true);
  pollTimer=setInterval(()=>refresh(),1000);
 }
 document.addEventListener('visibilitychange',followVisibility);
 window.addEventListener('focus',()=>refresh(true));
 paint();followVisibility();
})();
