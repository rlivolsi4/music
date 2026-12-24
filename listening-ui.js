(()=>{
 const $=s=>document.querySelector(s),dialog=$('#listening-view'),norm=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');let state={playing:false},dragging=null,seeking=false,roomAlbumId=null,lyricKey='',tracklistKey='';
 const workspace=document.querySelector('.room-workspace'),trackPanel=$('#room-tracks-panel'),tracklist=$('#listening-tracklist');trackPanel.append(tracklist);tracklist.open=true;
 const emptyTracks=document.createElement('div');emptyTracks.className='room-empty-context';const tracksCopy=document.createElement('p'),tracksAction=document.createElement('button');tracksAction.type='button';emptyTracks.append(tracksCopy,tracksAction);trackPanel.append(emptyTracks);
 tracksAction.onclick=()=>{if(!window.musicRoomReview.canClose())return;if(window.musicLyrics?.hasDraft()){setTab('lyrics');return;}if($('#editor').open&&window.musicPolish?.isDirty('album')){toast('Save or discard the open album first.');return;}const album=roomAlbum(),item=roomItem();dialog.close();if(album)open(album);else{open();form.elements.album.value=item?.album||'';form.elements.artist.value=item?.artist||'';form.elements.album.dispatchEvent(new Event('input',{bubbles:true}));form.elements.artist.dispatchEvent(new Event('input',{bubbles:true}));}};

 function setTab(tab){workspace.dataset.tab=tab;$('#room-content').scrollTop=0;for(const button of document.querySelectorAll('[data-room-tab]')){const selected=button.dataset.roomTab===tab;button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;}$('#room-content').setAttribute('aria-labelledby','room-tab-'+tab);document.dispatchEvent(new CustomEvent('musicbook-room-tab',{detail:tab}));}
 for(const [i,button]of [...document.querySelectorAll('[data-room-tab]')].entries()){button.onclick=()=>setTab(button.dataset.roomTab);button.onkeydown=e=>{const buttons=[...document.querySelectorAll('[data-room-tab]')];let next;if(e.key==='ArrowRight')next=(i+1)%3;else if(e.key==='ArrowLeft')next=(i+2)%3;else if(e.key==='Home')next=0;else if(e.key==='End')next=2;if(next!==undefined){e.preventDefault();setTab(buttons[next].dataset.roomTab);buttons[next].focus();}};}
 const playbackKey=t=>t?norm(t.artist)+'|'+norm(t.title):'';
 const format=ms=>{const s=Math.max(0,Math.floor(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
 const position=()=>Math.min(state.item?.duration||0,(state.progress||0)+(state.playing?Math.max(0,Date.now()-(state.receivedAt||Date.now())):0));
 const seekBar=$('#spotify-progress'),elapsed=$('#spotify-elapsed'),remaining=$('#spotify-remaining');
 // Keep visual smoothing separate from the playback clock used by lyrics.
 let preview=null,shown=0,previousAt=0,previousItem=null
 function displayPosition(){
  const now=Date.now(),actual=position(),item=state.item
  const identity=item?.uri||item?.title
  let value=actual
  if(preview&&preview.identity===identity){
   const expected=preview.value+(state.playing?Math.max(0,now-preview.at):0)
   if(seeking||now<preview.until){
    if(seeking||Math.abs(actual-expected)>500)value=expected
   }else preview=null
  }else preview=null
  const delta=now-previousAt
  if(state.playing&&previousItem===identity&&delta>=0&&delta<250&&!seeking){
   const predicted=shown+delta
   const drift=value-predicted
   if(Math.abs(drift)<1500)value=predicted+Math.max(-delta*.5,Math.min(delta*.5,drift*delta/400))
  }
  previousItem=identity
  previousAt=now
  shown=Math.max(0,Math.min(value,item?.duration||0))
  return shown
 }
 function timeline(){
  if(!seekBar)return;
  const duration=state.item?.duration||0,value=dragging===seekBar?Number(seekBar.value):displayPosition();
  const disabled=!!(!duration||!state.connected||(state.source==='mac'&&state.capabilities&&!state.capabilities.some(c=>c.id===24&&c.enabled)));
  if(seekBar.disabled!==disabled)seekBar.disabled=disabled;
  if(dragging!==seekBar){
   if(Number(seekBar.max)!==Math.max(1,duration))seekBar.max=Math.max(1,duration);
   if(Number(seekBar.value)!==Math.round(value))seekBar.value=value;
  }
  const fill=Math.min(100,duration?value/duration*100:0)+'%',time=format(value),left='−'+format(Math.max(0,duration-value)),label=time+' of '+format(duration);
  if(seekBar.style.getPropertyValue('--seek-fill')!==fill)seekBar.style.setProperty('--seek-fill',fill);
  if(seekBar.getAttribute('aria-valuetext')!==label)seekBar.setAttribute('aria-valuetext',label);
  if(elapsed.textContent!==time)elapsed.textContent=time;
  if(remaining.textContent!==left)remaining.textContent=left;
 }
 function roomAlbum(){return roomAlbumId?albums.find(a=>a.id===roomAlbumId):matchedAlbum();}
 function roomItem(album=roomAlbum()){return !roomAlbumId||window.musicPlaybackContext.sameAlbum(album,state.item)?state.item:null;}
 function matchedAlbum(){return window.musicPlaybackContext.findAlbum(albums,state.item);}
 const artworkSources=new WeakMap();
 function art(node,url,title){if(!node)return;if(artworkSources.get(node)===url)return;artworkSources.set(node,url);node.replaceChildren();if(url){const img=document.createElement('img');img.decoding='async';img.src=url;img.alt=title+' album cover';img.onerror=()=>{if(img.parentNode===node)node.replaceChildren(document.createTextNode('♫'));};node.append(img);}else node.textContent='♫';}
 function dockContext(current=dialog.open&&roomItem()){const player=$('#spotify-player'),item=state.item;if(!player)return;const listening=dialog.open&&!!current,lyrics=$('#lyrics-dialog').open;const sameLyrics=lyrics&&norm($('#lyrics-title').textContent)===norm(item?.title)&&norm($('#lyrics-artist').textContent)===norm(item?.artist);player.classList.toggle('dock-focused',listening||sameLyrics);const editor=$('#editor'),sameEditor=editor.open&&norm(form.elements.album.value)===norm(item?.album)&&norm(form.elements.artist.value)===norm(item?.artist);const queued=albums.find(a=>a.id===listeningState.current),sameQueue=window.musicPlaybackContext.sameAlbum(queued,item);player.classList.toggle('dock-no-art',sameEditor||(document.body.dataset.page==='home'&&!!sameQueue));document.body.classList.toggle('dock-matches-turntable',!!sameQueue&&!!state.connected);}
 let renderedTracks=null,activeRow=-1,renderedAlbumId=null;
 const roomList=$('#listening-album-tracks');
 function favoriteChanged(id,key,value){
  if(!dialog.open||!id||renderedAlbumId!==id)return;
  for(const heart of roomList.querySelectorAll('[data-favorite-key]')){
   if(heart.dataset.favoriteKey!==key)continue;
   heart.textContent=value?'♥':'♡';heart.setAttribute('aria-pressed',String(value));
  }
 }
 function highlight(i,current){
  const b=roomList.children[i]?.querySelector('.room-track');
  if(!b)return;
  b.classList.toggle('current',current);
  if(current)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');
  b.firstElementChild.textContent=current?'▶':String(i+1).padStart(2,'0');
 }
 function renderRoom(album,item){if(!dialog.open)return;window.musicRoomReview?.update(album,item);tracksCopy.textContent=album?'This album has no saved tracklist yet.':item?.album?'Add '+item.album+' to your cabinet to see its full tracklist.':'Add the album to your cabinet to see its full tracklist.';tracksAction.textContent=album?'Find tracks & cover':'Add album to cabinet';tracksAction.disabled=!album&&!item;const tracks=album?.tracks||[],index=item?window.musicPlaybackContext.trackIndex(tracks,item):-1;$('#room-play-album').hidden=!!item||!album;if(album&&!item)window.musicServices.bind($('#room-play-album'),{type:'album',albumId:album.id,album:album.album,artist:album.artist});$('#listening-track-position').textContent=index>=0?'Track '+(index+1)+' of '+tracks.length+(!state.playing?' · Paused':''):roomAlbumId&&!item?'Ready to listen':item?(state.playing?'Playing':state.lastKnown?'Last listened':'Paused'):'';$('#listening-tracklist').hidden=false;emptyTracks.hidden=!!tracks.length;const key=tracks.length?'album:'+album.id:'empty:'+playbackKey(item);
 if(tracklistKey!==key||renderedTracks!==album?.tracks){
 tracklistKey=key;renderedTracks=album?.tracks;renderedAlbumId=album?.id;activeRow=index;
 $('#listening-album-tracks').replaceChildren();if(!tracks.length&&item){const current=document.createElement('p');current.className='room-current-track';current.textContent=item.title+' · '+item.artist;$('#listening-album-tracks').append(current);}const liked=new Set(window.albumFavorites.titles(album,songLibrary));for(const [i,t]of tracks.entries()){const b=document.createElement('button');b.type='button';const number=document.createElement('span'),name=document.createElement('span'),length=document.createElement('span');
 number.textContent=i===index?'▶':String(i+1).padStart(2,'0');name.textContent=t.title;
 const seconds=Math.round(t.duration/1000);
 if(seconds>0)length.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
 b.append(number,name,length);b.className='room-track'+(i===index?' current':'');if(i===index)b.setAttribute('aria-current','true');const playRow={type:'track',title:t.title,artist:t.artist||album.artist,album:album.album,albumId:album.id,catalogId:t.catalogId};window.musicServices.bind(b,playRow,'title');b.onclick=()=>window.musicSpotify.play(playRow);const line=document.createElement('div'),heart=document.createElement('button');
 line.className='room-song-line';heart.type='button';heart.setAttribute('aria-label','Favorite '+t.title);
 const on=liked.has(t.title);
 heart.dataset.favoriteKey=window.albumFavorites.favoriteKey(t.title);
 heart.textContent=on?'♥':'♡';heart.setAttribute('aria-pressed',String(on));
 heart.onclick=async()=>{
  heart.disabled=true;
  try{await writeAlbumHeart(album.id,t.title,heart.getAttribute('aria-pressed')!=='true')}
  catch(e){$('#room-status').textContent=e.message}finally{heart.disabled=false}
 };
 line.append(b,heart);roomList.append(line);
 }
 }else if(activeRow!==index){
  highlight(activeRow,false);highlight(index,true);activeRow=index;
 }
 const nextKey=item?playbackKey(item)+'|'+norm(item.album):'waiting';if(lyricKey!==nextKey){if(window.musicLyrics?.hasDraft()){$('#room-status').textContent='Song changed. Save or cancel your lyric note to follow the next track.';return;}if(!item){if(lyricKey!=='waiting'){window.musicLyrics?.endInline();$('#listening-lyrics-host').textContent='Choose Lyrics beside a song in the album’s tracklist to read and annotate it.';lyricKey='waiting';}return;}$('#room-status').textContent='';lyricKey=nextKey;$('#listening-lyrics-host').replaceChildren();window.musicLyrics?.open(item,{inline:$('#listening-lyrics-host')});}}
 let paintedCover;
 function paint(){const dockAlbum=matchedAlbum();art($('#spotify-mini-cover'),dockAlbum?.coverData||state.item?.cover||'',state.item?.album||'Current');const album=roomAlbumId?roomAlbum():dockAlbum,item=roomItem(album),cover=album?.coverData||item?.cover||'';const albumName=album?.album||item?.album||'',artistName=album?.artist||item?.artist||'';if(dialog.dataset.atmosphereAlbum!==albumName)dialog.dataset.atmosphereAlbum=albumName;if(dialog.dataset.atmosphereArtist!==artistName)dialog.dataset.atmosphereArtist=artistName;if(paintedCover!==cover){paintedCover=cover;dialog.style.setProperty('--listening-art',cover?'url('+JSON.stringify(cover)+')':'none');}art($('#listening-cover'),cover,album?.album||item?.album||'Current');if($('#spotify-listening-open'))$('#spotify-listening-open').disabled=!state.item;$('#listening-title').textContent=item?.title||album?.album||'Nothing playing';$('#listening-artist').textContent=item?.artist||album?.artist||'';$('#listening-album').textContent=item&&norm(item.album)!==norm(item.title)?item.album:'';renderRoom(album,item);$('#listening-open-album').hidden=!album;dockContext(item);timeline();}
 function openRoom(album=null){if(!window.musicRoomReview?.canClose()){setTab('notes');return;}if(window.musicLyrics?.hasDraft()){$('#room-status').textContent='Save or cancel your lyric note before changing views.';return;}roomAlbumId=album?.id||null;lyricKey='';tracklistKey='';$('#room-status').textContent='';setTab('lyrics');if(!dialog.open){dialog.showModal();dialog.scrollTop=0;dialog.scrollLeft=0;document.dispatchEvent(new Event('musicbook-listening-open'));}paint();}if($('#spotify-listening-open'))$('#spotify-listening-open').onclick=()=>openRoom();window.musicListeningRoom={open:openRoom,favoriteChanged};
 $('#room-play-album').onclick=()=>{const album=roomAlbum();if(album)window.musicSpotify.play({type:'album',album:album.album,artist:album.artist,albumId:album.id});};
 $('#listening-open-album').onclick=()=>{if(!window.musicRoomReview.canClose()){setTab('notes');return;}if(window.musicLyrics?.hasDraft()){setTab('lyrics');$('#room-status').textContent='Save or cancel your lyric note before opening the album.';return;}const album=roomAlbum();if(album){
  const tab=workspace.dataset.tab,explicit=!!roomAlbumId;
  window.openRoomRecord(album,()=>{
   openRoom(explicit?(albums.find(a=>a.id===album.id)||album):null);
   if(dialog.open)setTab(tab);
  });
 }};
 function close(){if(!window.musicRoomReview.canClose()){setTab('notes');return;}if(window.musicLyrics?.hasDraft()){setTab('lyrics');$('#room-status').textContent='Save or cancel your lyric note before closing.';return;}dialog.close();}$('#listening-close').onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();close();});dialog.addEventListener('close',()=>{window.musicRoomReview.closed();window.musicLyrics?.endInline();roomAlbumId=null;lyricKey='';dockContext();});
 if(seekBar){
  let queued=null
  seekBar.addEventListener('input',()=>{dragging=seekBar;timeline()})
  seekBar.addEventListener('change',async()=>{
   dragging=null
   previousAt=0
   const at=Date.now()
   preview=queued={value:Math.round(Number(seekBar.value)),at,until:at+2000,identity:state.item?.uri||state.item?.title}
   timeline()
   if(seeking)return
   seeking=true
   try{
    while(queued){
     const request=queued
     queued=null
     if(request.identity!==(state.item?.uri||state.item?.title))break
     try{
      await window.musicSpotify.seek(request.value)
      request.until=Date.now()+2200
     }catch(e){
      if(preview===request)preview=null
      $('#spotify-player-message').textContent=window.musicFeedback.message(e)
     }
    }
   }finally{seeking=false;timeline()}
  })
  seekBar.addEventListener('blur',()=>{dragging=null;timeline()})
  seekBar.addEventListener('pointercancel',()=>{dragging=null;timeline()})
 }

 document.addEventListener('musicbook-playback',event=>{const previous=state;state=event.detail;const changed=['title','artist','album','uri','cover'].some(key=>previous.item?.[key]!==state.item?.[key])||['playing','connected','lastKnown'].some(key=>previous[key]!==state[key]);if(changed)paint();else timeline();syncClock();});
 const dock=$('#spotify-player')
 let clock=null,lastFrame=0
 function frame(time){
  if(time-lastFrame>=32){
   if(!dragging)timeline()
   lastFrame=time
  }
  clock=requestAnimationFrame(frame)
 }
 function syncClock(){
  if(document.hidden||dock.hidden||dock.dataset.magnet==='closed'||!state.playing||!state.item?.duration){cancelAnimationFrame(clock);clock=null;previousAt=0}
  else if(!clock)clock=requestAnimationFrame(frame);
 }
 new MutationObserver(()=>{
  syncClock()
  if(!dock.hidden&&dock.dataset.magnet!=='closed')timeline()
 }).observe(dock,{attributes:true,attributeFilter:['hidden','data-magnet']})
 document.addEventListener('visibilitychange',()=>{syncClock();if(!document.hidden)timeline()});
 let dockFrame=0;new MutationObserver(records=>{if(!records.some(r=>r.target.tagName==='DIALOG'||r.target.id==='spotify-player'||r.target.id==='home-page'))return;if(!dockFrame)dockFrame=requestAnimationFrame(()=>{dockFrame=0;dockContext();});}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open','hidden']});state=window.musicSpotify?.getState()||state;paint();syncClock();
})();
