(()=>{
 const $=s=>document.querySelector(s),dialog=$('#listening-view'),norm=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');let state={playing:false},dragging=null,seeking=false,roomAlbumId=null,lyricKey='',tracklistKey='';
 const workspace=document.querySelector('.room-workspace'),trackPanel=$('#room-tracks-panel'),tracklist=$('#listening-tracklist');trackPanel.append(tracklist);tracklist.open=true;
 const emptyTracks=document.createElement('div');emptyTracks.className='room-empty-context';const tracksCopy=document.createElement('p'),tracksAction=document.createElement('button');tracksAction.type='button';emptyTracks.append(tracksCopy,tracksAction);trackPanel.append(emptyTracks);
 tracksAction.onclick=()=>{if(!window.musicRoomReview.canClose())return;if(window.musicLyrics?.hasDraft()){setTab('lyrics');return;}if($('#editor').open&&window.musicPolish?.isDirty('album')){toast('Save or discard the open album first.');return;}const album=roomAlbum(),item=roomItem();dialog.close();if(album)open(album);else{open();form.elements.album.value=item?.album||'';form.elements.artist.value=item?.artist||'';form.elements.album.dispatchEvent(new Event('input',{bubbles:true}));form.elements.artist.dispatchEvent(new Event('input',{bubbles:true}));}};

 function setTab(tab){workspace.dataset.tab=tab;$('#room-content').scrollTop=0;for(const button of document.querySelectorAll('[data-room-tab]')){const selected=button.dataset.roomTab===tab;button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;}$('#room-content').setAttribute('aria-labelledby','room-tab-'+tab);document.dispatchEvent(new CustomEvent('musicbook-room-tab',{detail:tab}));}
 for(const [i,button]of [...document.querySelectorAll('[data-room-tab]')].entries()){button.onclick=()=>setTab(button.dataset.roomTab);button.onkeydown=e=>{const buttons=[...document.querySelectorAll('[data-room-tab]')];let next;if(e.key==='ArrowRight')next=(i+1)%3;else if(e.key==='ArrowLeft')next=(i+2)%3;else if(e.key==='Home')next=0;else if(e.key==='End')next=2;if(next!==undefined){e.preventDefault();setTab(buttons[next].dataset.roomTab);buttons[next].focus();}};}
 const songKey=t=>t?norm(t.artist)+'|'+norm(t.title):'';
 const format=ms=>{const s=Math.max(0,Math.floor(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
 const position=()=>Math.min(state.item?.duration||0,(state.progress||0)+(state.playing?Math.max(0,Date.now()-(state.receivedAt||Date.now())):0));
 const seekBar=$('#spotify-progress'),elapsed=$('#spotify-elapsed'),remaining=$('#spotify-remaining');
 function timeline(){
  if(!seekBar)return;
  const duration=state.item?.duration||0,value=dragging===seekBar?Number(seekBar.value):position();
  const disabled=!!(!duration||seeking||!state.connected||(state.source==='mac'&&state.capabilities&&!state.capabilities.some(c=>c.id===24&&c.enabled)));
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
 function roomItem(){const album=roomAlbum();return !roomAlbumId||window.musicPlaybackContext.sameAlbum(album,state.item)?state.item:null;}
 function matchedAlbum(){return window.musicPlaybackContext.findAlbum(albums,state.item);}
 const artworkSources=new WeakMap();
 function art(node,url,title){if(!node)return;if(artworkSources.get(node)===url)return;artworkSources.set(node,url);node.replaceChildren();if(url){const img=document.createElement('img');img.decoding='async';img.src=url;img.alt=title+' album cover';img.onerror=()=>{if(img.parentNode===node)node.replaceChildren(document.createTextNode('♫'));};node.append(img);}else node.textContent='♫';}
 function dockContext(){const player=$('#spotify-player'),item=state.item;if(!player)return;const listening=dialog.open&&!!roomItem(),lyrics=$('#lyrics-dialog').open;const sameLyrics=lyrics&&norm($('#lyrics-title').textContent)===norm(item?.title)&&norm($('#lyrics-artist').textContent)===norm(item?.artist);player.classList.toggle('dock-focused',listening||sameLyrics);const editor=$('#editor'),sameEditor=editor.open&&norm(form.elements.album.value)===norm(item?.album)&&norm(form.elements.artist.value)===norm(item?.artist);const queued=albums.find(a=>a.id===listeningState.current),sameQueue=window.musicPlaybackContext.sameAlbum(queued,item);player.classList.toggle('dock-no-art',sameEditor||(document.body.dataset.page==='home'&&!!sameQueue));document.body.classList.toggle('dock-matches-turntable',!!sameQueue&&!!state.connected);}
 function renderRoom(album,item){if(!dialog.open)return;window.musicRoomReview?.update(album,item);tracksCopy.textContent=album?'This album has no saved tracklist yet.':item?.album?'Add '+item.album+' to your cabinet to see its full tracklist.':'Add the album to your cabinet to see its full tracklist.';tracksAction.textContent=album?'Find tracks & cover':'Add album to cabinet';tracksAction.disabled=!album&&!item;const tracks=album?.tracks||[],index=item?window.musicPlaybackContext.trackIndex(tracks,item):-1;$('#room-play-album').hidden=!!item||!album;$('#listening-track-position').textContent=index>=0?'Track '+(index+1)+' of '+tracks.length+(!state.playing?' · Paused':''):roomAlbumId&&!item?'Ready to listen':item?(state.playing?'Playing':state.lastKnown?'Last listened':'Paused'):'';$('#listening-tracklist').hidden=false;emptyTracks.hidden=!!tracks.length;const key=(album?.id||'')+'|'+(item?.title||'')+'|'+(item?.artist||'');if(tracklistKey!==key){tracklistKey=key;$('#listening-album-tracks').replaceChildren();if(!tracks.length&&item){const current=document.createElement('p');current.className='room-current-track';current.textContent=item.title+' · '+item.artist;$('#listening-album-tracks').append(current);}const liked=new Set(window.albumFavorites.titles(album,songLibrary));for(const [i,t]of tracks.entries()){const b=document.createElement('button');b.type='button';const number=document.createElement('span'),name=document.createElement('span'),length=document.createElement('span');
 number.textContent=i===index?'▶':String(i+1).padStart(2,'0');name.textContent=t.title;
 const seconds=Math.round(t.duration/1000);
 if(seconds>0)length.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
 b.append(number,name,length);b.className='room-track'+(i===index?' current':'');if(i===index)b.setAttribute('aria-current','true');b.onclick=()=>window.musicSpotify.play({type:'track',title:t.title,artist:t.artist||album.artist,album:album.album,albumId:album.id});const line=document.createElement('div'),heart=document.createElement('button');
 line.className='room-song-line';heart.type='button';heart.setAttribute('aria-label','Favorite '+t.title);
 function paintHeart(on){heart.textContent=on?'♥':'♡';heart.setAttribute('aria-pressed',String(on))}
 paintHeart(liked.has(t.title));
 heart.onclick=async()=>{
  heart.disabled=true;
  try{
   const key=songKey(t.title),value=heart.getAttribute('aria-pressed')!=='true';
   const overrides=await window.music.setAlbumFavorite(album.id,key,value);
   album.albumFavoriteOverrides=overrides;
   if(editing===album.id&&$('#editor').open){albumFavoriteOverrides=overrides;renderTracks()}
   paintHeart(value);
  }catch(e){$('#room-status').textContent=e.message}finally{heart.disabled=false}
 };
 line.append(b,heart);$('#listening-album-tracks').append(line);}}
 const nextKey=item?songKey(item)+'|'+norm(item.album):'waiting';if(lyricKey!==nextKey){if(window.musicLyrics?.hasDraft()){$('#room-status').textContent='Song changed. Save or cancel your lyric note to follow the next track.';return;}if(!item){if(lyricKey!=='waiting'){window.musicLyrics?.endInline();$('#listening-lyrics-host').textContent='Choose Lyrics beside a song in the album’s tracklist to read and annotate it.';lyricKey='waiting';}return;}$('#room-status').textContent='';lyricKey=nextKey;$('#listening-lyrics-host').replaceChildren();window.musicLyrics?.open(item,{inline:$('#listening-lyrics-host')});}}
 function paint(){const dockAlbum=matchedAlbum();art($('#spotify-mini-cover'),dockAlbum?.coverData||state.item?.cover||'',state.item?.album||'Current');const item=roomItem(),album=roomAlbum(),cover=album?.coverData||item?.cover||'';const albumName=album?.album||item?.album||'',artistName=album?.artist||item?.artist||'';if(dialog.dataset.atmosphereAlbum!==albumName)dialog.dataset.atmosphereAlbum=albumName;if(dialog.dataset.atmosphereArtist!==artistName)dialog.dataset.atmosphereArtist=artistName;const background=cover?'url('+JSON.stringify(cover)+')':'none';if(dialog.style.getPropertyValue('--listening-art')!==background)dialog.style.setProperty('--listening-art',background);art($('#listening-cover'),cover,album?.album||item?.album||'Current');if($('#spotify-listening-open'))$('#spotify-listening-open').disabled=!state.item;$('#listening-title').textContent=item?.title||album?.album||'Nothing playing';$('#listening-artist').textContent=item?.artist||album?.artist||'';$('#listening-album').textContent=item&&norm(item.album)!==norm(item.title)?item.album:'';renderRoom(album,item);$('#listening-open-album').hidden=!album;dockContext();timeline();}
 function openRoom(album=null){if(!window.musicRoomReview?.canClose()){setTab('notes');return;}if(window.musicLyrics?.hasDraft()){$('#room-status').textContent='Save or cancel your lyric note before changing views.';return;}roomAlbumId=album?.id||null;lyricKey='';tracklistKey='';$('#room-status').textContent='';setTab('lyrics');if(!dialog.open){dialog.showModal();dialog.scrollTop=0;dialog.scrollLeft=0;document.dispatchEvent(new Event('musicbook-listening-open'));}paint();}if($('#spotify-listening-open'))$('#spotify-listening-open').onclick=()=>openRoom();window.musicListeningRoom={open:openRoom};
 $('#room-play-album').onclick=()=>{const album=roomAlbum();if(album)window.musicSpotify.play({type:'album',album:album.album,artist:album.artist,albumId:album.id});};
 $('#listening-open-album').onclick=()=>{if(!window.musicRoomReview.canClose()){setTab('notes');return;}if(window.musicLyrics?.hasDraft()){setTab('lyrics');$('#room-status').textContent='Save or cancel your lyric note before opening the album.';return;}const album=roomAlbum();if(album){
  const tab=workspace.dataset.tab,explicit=!!roomAlbumId;
  window.openRoomRecord(album,()=>{
   openRoom(explicit?(albums.find(a=>a.id===album.id)||album):null);
   if(dialog.open)setTab(tab);
  });
 }};
 function close(){if(!window.musicRoomReview.canClose()){setTab('notes');return;}if(window.musicLyrics?.hasDraft()){setTab('lyrics');$('#room-status').textContent='Save or cancel your lyric note before closing.';return;}dialog.close();}$('#listening-close').onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();close();});dialog.addEventListener('close',()=>{window.musicRoomReview.closed();window.musicLyrics?.endInline();roomAlbumId=null;lyricKey='';dockContext();});
 for(const prefix of ['spotify']){const range=$('#'+prefix+'-progress');if(!range)continue;range.addEventListener('input',()=>{dragging=range;timeline();});range.addEventListener('change',async()=>{const value=Math.round(Number(range.value));seeking=true;dragging=null;timeline();try{await window.musicSpotify.seek(value);$('#spotify-player-message').textContent='';}catch(e){const message=window.musicFeedback.message(e);$('#spotify-player-message').textContent=message;}finally{seeking=false;timeline();}});range.addEventListener('blur',()=>{dragging=null;timeline();});}

 document.addEventListener('musicbook-playback',event=>{const previous=state;state=event.detail;const changed=['title','artist','album','uri','cover'].some(key=>previous.item?.[key]!==state.item?.[key])||['playing','connected','lastKnown'].some(key=>previous[key]!==state[key]);if(changed)paint();else timeline();syncClock();});
 let clock=null;
 function syncClock(){
  if(document.hidden||!state.playing||!state.item?.duration){clearInterval(clock);clock=null}
  else if(!clock)clock=setInterval(timeline,500);
 }
 document.addEventListener('visibilitychange',()=>{syncClock();if(!document.hidden)timeline()});
 let dockFrame=0;new MutationObserver(records=>{if(!records.some(r=>r.target.tagName==='DIALOG'||r.target.id==='spotify-player'||r.target.id==='home-page'))return;if(!dockFrame)dockFrame=requestAnimationFrame(()=>{dockFrame=0;dockContext();});}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open','hidden']});state=window.musicSpotify?.getState()||state;paint();syncClock();
})();
