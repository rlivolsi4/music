// A home for deliberate listening: queue order and chronology, never recommendations.
(()=>{
 const $=s=>document.querySelector(s),drawAnother=document.querySelector('#home-draw-another');let state=window.musicSpotify?.getState()||{},paintKey='',drawnId=null;
 $('#home-find').onsubmit=e=>{
  e.preventDefault();
  $('#search').value=e.target.querySelector('input').value.trim();
  showPage('albums');
  $('#search').dispatchEvent(new Event('input',{bubbles:true}));
  $('#search').focus();
 };
 function placeButton(album,action,label){
  const b=el('button','home-text-action',label);
  b.type='button';
  b.onclick=async()=>{
   b.disabled=true;
   try{await changeListening(album.id,action);if(action==='current')$('#home-now').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}
   catch(e){toast(e.message);b.disabled=false}
  };
  return b;
 }
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
 function cover(album,item){if(album)return artwork(album);const n=el('div','home-cover-placeholder','◎');if(/^https:\/\/i\.scdn\.co\//.test(item?.cover||'')){const img=el('img');img.src=item.cover;img.alt=item.album+' album cover';n.replaceChildren(img);}return n;}
 function albumCard(a){const b=el('button','home-record');b.type='button';b.dataset.contextAlbum=a.id;b.setAttribute('aria-label','Open '+a.album);b.append(cover(a),el('strong','',a.album),el('small','',a.artist));b.onclick=()=>open(a);return b;}
 const queueSheet=el('dialog','queue-sheet');
 queueSheet.setAttribute('aria-label','Up next');
 const closeQueue=el('button','','Close');closeQueue.onclick=()=>queueSheet.close();
 const heading=el('div','home-section-heading');heading.append(el('h2','','Up next'),closeQueue);
 queueSheet.append(heading);document.body.append(queueSheet);
 const list=$('#home-queue-list'),slot=list.parentNode;
 queueSheet.onclose=()=>{slot.append(list);list.scrollTop=0;$('#home-queue-count')?.focus({preventScroll:true})};
 function render(){if($('#home-page').hidden)return;const current=albums.find(a=>a.id===listeningState.current),live=current&&window.musicPlaybackContext.sameAlbum(current,state.item)?state.item:null,album=current,item=album;
 const root=$('#home-now');document.body.classList.toggle('home-showing-record',!!live);
 root.hidden=false;root.replaceChildren();
 $('#home-page .home-queue').hidden=albums.length<2&&!listeningState.next.length;
 $('#home-added').closest('.home-record-section').hidden=!albums.length;
 root.classList.toggle('empty-deck',!current);
 if(!current){
  const copy=el('div','home-now-copy'),pick=el('button','primary',albums.length?'Choose an album':'Add your first album');
  pick.type='button';pick.onclick=()=>albums.length?showPage('albums'):open();
  copy.append(el('div','eyebrow','Turntable'),el('h2','','Pick a record'),pick);
  if(!albums.length){
   const source=$('#music-service'),label=el('label','first-service','Listen with');
   const select=el('select','');
   for(const option of source.options)select.add(new Option(option.text,option.value));
   select.value=source.value;
   select.onchange=()=>{source.value=select.value;source.dispatchEvent(new Event('change',{bubbles:true}));describe()};
   const hint=el('p','first-service-hint');hint.id='first-service-hint';hint.setAttribute('role','status');
   select.setAttribute('aria-describedby',hint.id);
   function describe(){
    hint.textContent=select.value==='spotify'&&window.musicServices.direct()?'Choose a record, then press Play album. If you see Find in Spotify, start the album there and Sonically will bring you back.':
    select.value==='apple'&&window.sonicallyMacPlayback?'Songs in your Music library can play directly. Other selections open Apple Music.':
    'Open a saved link or search in '+select.selectedOptions[0].text+'.';
   }
   describe();label.append(select);copy.insertBefore(label,pick);copy.insertBefore(hint,pick);
  }
  const record=el('button','empty-vinyl');
  record.type='button';
  record.setAttribute('aria-label',pick.textContent);
  record.onclick=pick.onclick;
  record.append($('#contour-deck').content.cloneNode(true));
  root.append(record,copy);
 }
 const head=el('div','eyebrow','On the turntable');
  if(item){const layout=el('div','home-now-layout'),art=el('button','home-sleeve');art.type='button';art.setAttribute('aria-label','Open listening room');art.append(cover(album,item));art.onclick=()=>window.musicListeningRoom.open(live?null:album);const copy=el('div','home-now-copy');copy.append(head,el('h2','',item.album),el('p','home-artist',album?.artist||item.artist));copy.append(el('p','home-year',[album.year,album.tracks?.length?album.tracks.length+' tracks':''].filter(Boolean).join(' · ')));
 const track=el('p','home-track');track.hidden=!live;copy.append(track);const progress=el('div','album-progress');progress.setAttribute('role','progressbar');progress.setAttribute('aria-label','Album position');const segments=el('div','album-progress-segments');segments.setAttribute('aria-hidden','true');
 segments.style.columnGap='min(3px, '+(22/Math.max(1,album.tracks?.length||0))+'%)';
 for(const t of album.tracks||[]){
  const segment=el('span','album-progress-segment');
  segment.title=t.title;
  if(t.duration>0)segment.style.flexGrow=String(Math.max(0.4,Math.min(3,t.duration/210000)));
  segments.append(segment);
 }progress.append(segments,el('span','album-progress-label'));copy.append(progress);progress.hidden=!live;const primary=el('button','primary','');
 primary.type='button';primary.id='home-service';
 const destination={type:'album',albumId:album.id,album:album.album,artist:album.artist};
 window.musicServices.bind(primary,destination);
 primary.onclick=()=>window.musicSpotify.play(destination);
 const actions=el('div','deck-actions');
 const queueButton=el('button','home-text-action queue-view','Queue');
 queueButton.type='button';queueButton.onclick=()=>listeningState.next.length?showQueue():showPage('albums');
 if(!listeningState.next.length){queueButton.hidden=albums.length===1;queueButton.textContent='Add to queue';queueButton.title='Choose another album from Cabinet'}
 const more=el('details','deck-more'),toggle=el('summary','','•••');
 toggle.setAttribute('aria-label','Turntable options');
 more.append(toggle,placeButton(album,'clear','Clear turntable'));
 more.addEventListener('focusout',()=>setTimeout(()=>{if(!more.contains(document.activeElement))more.open=false},0));
 more.onkeydown=e=>{if(e.key==='Escape'){more.open=false;toggle.focus()}};
 actions.append(primary,queueButton,more);
 const room=el('button','home-text-action room-link','Listening room');room.type='button';room.dataset.roomAction='true';room.onclick=art.onclick;
 const links=el('div','home-links'),details=el('button','home-text-action','Album notes');
 details.type='button';details.onclick=()=>open(album);links.append(details,room);
 copy.append(actions,links);
 if(albums.length===1&&window.musicServices.direct()){
  const hint=el('p','first-service-hint','Press Play on the album in Spotify. Keep Spotify in front until the music starts.');
  hint.id='first-play-help';copy.append(hint)
 }
 layout.append(art,copy);root.append(layout);}paintPlayback();
  const queue=$('#home-queue-list'),queueScroll=queue.scrollTop;queue.replaceChildren();const next=listeningState.next.map(id=>albums.find(a=>a.id===id)).filter(Boolean);for(const [i,a]of next.entries()){const row=el('div','home-queue-row');row.dataset.contextAlbum=a.id;const b=el('button','home-queue-record');b.type='button';b.append(el('span','home-queue-number',String(i+1).padStart(2,'0')),cover(a));const copy=el('span','home-queue-copy');copy.append(el('strong','',a.album),el('small','',a.artist));b.append(copy);b.onclick=()=>{if(queueSheet.open)queueSheet.close();open(a)};row.append(b);const actions=el('div','home-queue-actions');function action(symbol,label,command,disabled=false){const button=el('button','',symbol);button.type='button';button.disabled=disabled;button.title=label;button.setAttribute('aria-label',label);button.onclick=async()=>{button.disabled=true;try{await changeListening(a.id,command);}catch(e){toast(e.message);button.disabled=false;}};actions.append(button);}const play=el('button','','▶');
  const queued={type:'album',albumId:a.id,album:a.album,artist:a.artist};
  window.musicServices.bind(play,queued,'icon');
  play.onclick=()=>window.musicSpotify.play(queued);
  const more=el('button','queue-more','•••');more.setAttribute('aria-label','Manage '+a.album+' in queue');
  more.onclick=()=>{showQueue();row.scrollIntoView({block:'nearest'});actions.children[2].focus()};
  actions.append(play,more);
  action('◎','Put '+a.album+' on the turntable','current');action('↑','Move '+a.album+' up','up',i===0);action('↓','Move '+a.album+' down','down',i===next.length-1);action('×','Remove '+a.album+' from queue','clear');row.append(actions);window.turntableRoom.enableDrag(row,a);queue.append(row);}if(!next.length&&albums.length>(current?1:0)){const b=el('button','home-text-action','Choose from Cabinet');b.type='button';b.onclick=()=>showPage('albums');queue.append(b);}
  queue.scrollTop=queueScroll;queue.tabIndex=next.length>3?0:-1;queue.setAttribute('role','region');queue.setAttribute('aria-label','Up Next queue');let count=$('#home-queue-count');
  if(!count){
   count=el('button','home-text-action');count.id='home-queue-count';count.type='button';
   count.setAttribute('aria-controls',queue.id);
   queue.closest('.home-queue').querySelector('.home-section-heading').append(count);
  }
  function showQueue(){queueSheet.append(list);queueSheet.showModal();list.scrollTop=0}
  count.hidden=!next.length;count.removeAttribute('aria-expanded');count.setAttribute('aria-haspopup','dialog');
  count.textContent='View queue';count.onclick=showQueue;


  window.refreshHomeAtmosphere?.();
  renderDraw();
  const added=albums.filter(a=>albums.length<=6||a.id!==album?.id).sort((a,b)=>b.id-a.id).slice(0,6);$('#home-added').replaceChildren(...added.map(albumCard));if(!added.length)$('#home-added').append(el('p','home-quiet','Your collection starts with one record.'));
 }
 function renderDraw(){const section=$('#home-draw-section'),root=$('#home-draw');section.hidden=albums.length<2;root.replaceChildren();if(section.hidden)return;const album=albums.find(a=>a.id===drawnId)||albums[Math.floor(Math.random()*albums.length)];if(!album)return;drawnId=album.id;const art=albumCard(album);art.classList.add('home-draw-art');const copy=el('div','home-draw-copy');copy.append(el('span','signal-index','CABINET / '+String(album.id).padStart(3,'0')),el('h3','',album.album),el('p','home-artist',album.artist));const rating=window.musicRatingModel.albumScore(album);copy.append(el('span','home-draw-rating',rating==null?'Unrated':rating.toFixed(2)+' / 10'));const review=window.musicReviewFormat.plainText(album.notes,album.notesFormat);copy.append(el('blockquote','home-draw-review',review||''));const openButton=el('button','home-text-action','Open album ↗');openButton.type='button';openButton.onclick=()=>open(album);const actions=el('div','home-draw-actions');actions.append(openButton);
 if(album.id!==listeningState.current){
  actions.append(placeButton(album,'current','Put on Turntable'));
  if(!listeningState.next.includes(album.id))actions.append(placeButton(album,'next','＋ Queue'));
 }
 copy.append(actions);root.append(art,copy);drawAnother.disabled=albums.length<2;}
 drawAnother.textContent="Shuffle";drawAnother.title="Choose another recommendation";drawAnother.onclick=()=>{const pool=albums.filter(a=>a.id!==drawnId);if(pool.length){drawnId=pool[Math.floor(Math.random()*pool.length)].id;renderDraw();}};
 function paintPlayback(){if($('#home-page').hidden)return;const album=albums.find(a=>a.id===listeningState.current),live=album&&window.musicPlaybackContext.sameAlbum(album,state.item)?state.item:null,root=$('#home-now');document.body.classList.toggle('home-showing-record',!!live);const track=root.querySelector('.home-track');if(track){track.hidden=!live;const text=live?(state.lastKnown?'Last played · ':state.playing?'Playing · ':'Paused · ')+live.title:'';if(track.textContent!==text)track.textContent=text;}const action=()=>window.musicListeningRoom.open(live?null:album);for(const button of root.querySelectorAll('.home-sleeve,[data-room-action]'))button.onclick=action;
 const progress=root.querySelector('.album-progress');if(!progress)return;const count=album?.tracks?.length||0,index=live?window.musicPlaybackContext.trackIndex(album.tracks||[],live):-1;progress.hidden=index<0;
 if(index<0)return;
 const position=String(index+1);
 if(progress.getAttribute('aria-valuenow')===position)return;
 progress.setAttribute('aria-valuemin','1');
 progress.setAttribute('aria-valuemax',String(count));
 progress.setAttribute('aria-valuenow',position);
 progress.setAttribute('aria-valuetext','Track '+position+' of '+count);
 const label=progress.querySelector('.album-progress-label');
 label.replaceChildren(el('strong','',position.padStart(2,'0')),' / '+String(count).padStart(2,'0'));
 progress.querySelectorAll('.album-progress-segment').forEach((segment,i)=>{
  segment.classList.toggle('passed',i<index);
  segment.classList.toggle('current',i===index);
 });
 }
 document.addEventListener('musicbook-playback',e=>{state=e.detail;const signature=JSON.stringify([state.item?.uri,state.item?.title,state.item?.album,state.item?.artist,state.playing,state.lastKnown]);if(signature!==paintKey){paintKey=signature;paintPlayback();}});
 $('#home-cabinet').onclick=()=>showPage('albums');$('#home-add').onclick=()=>open();window.musicHome={render};document.body.dataset.page='home';render();
})();
