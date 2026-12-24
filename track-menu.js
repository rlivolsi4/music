// A single collection editor serves album tracks and their context menu.
(()=>{
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
 const dialog=el('dialog',null,'track-collection-dialog');dialog.id='track-collection-dialog';dialog.setAttribute('aria-labelledby','track-collection-title');document.body.append(dialog);
 window.musicTrackCollection=async track=>{
  if(!editing){toast('Save the album first, then add its songs.');return;}
  const albumId=editing,artist=track.artist||form.elements.artist.value,existing=songForTrack(track)||songLibrary.find(s=>songKey(s.title)===songKey(track.title)&&normalizeSong(s.artist)===normalizeSong(artist));
  dialog.replaceChildren();const formNode=el('form'),title=el('h2','Song collection.');title.id='track-collection-title';formNode.append(title,el('p',track.title+' · '+artist,'collection-track'));
  const choices=el('fieldset');choices.append(el('legend','Keep it among your favorites'));const options=[['alltime','All-time greats','The songs that mean the most.'],['honorable','Honorable mentions','A song worth keeping close.'],['none','Not in a collection','Keep it on the album only.']];const inputs=[];
  for(const [value,label,description]of options){const wrap=el('label',null,'collection-choice'),radio=el('input'),copy=el('span');radio.type='radio';radio.name='collection';radio.value=value;radio.checked=value===(['alltime','honorable'].includes(existing?.tier)?existing.tier:'none');copy.append(el('strong',label),el('small',description));wrap.append(radio,copy);choices.append(wrap);inputs.push(radio);}
  const rankLabel=el('label','Position (optional)','collection-rank'),rank=el('input');rank.type='number';rank.min='1';rank.step='1';rank.max='999999';rank.placeholder='Unranked';rank.value=existing?.rank||'';rankLabel.append(rank);const status=el('p');status.setAttribute('role','status');const actions=el('div',null,'collection-actions'),cancel=el('button','Cancel'),save=el('button','Save collection','primary');cancel.type='button';cancel.onclick=()=>dialog.close();save.type='submit';actions.append(cancel,save);formNode.append(choices,rankLabel,status,actions);dialog.append(formNode);
  function change(){rankLabel.hidden=inputs.find(r=>r.checked)?.value==='none';}choices.onchange=change;change();
  formNode.onsubmit=async e=>{e.preventDefault();if(editing!==albumId){status.textContent='Reopen this song from its album.';return;}const tier=inputs.find(r=>r.checked).value;if(rank.value&&(!Number.isSafeInteger(Number(rank.value))||Number(rank.value)<1)){status.textContent='Choose a whole-number position.';return;}save.disabled=cancel.disabled=true;status.textContent='Saving…';try{
   if(tier==='none'){if(existing&&['alltime','honorable'].includes(existing.tier)){const removed=await window.music.removeSong(existing.id);if(!removed){status.textContent='';return;}}}
   else {if(existing?.tier==='favorite'&&existing.albumId===albumId){const overrides=await window.music.setAlbumFavorite(albumId,window.albumFavorites.favoriteKey(track.title),isAlbumFavorite(track));albumFavoriteOverrides=overrides;const a=albums.find(a=>a.id===albumId);if(a)a.albumFavoriteOverrides=overrides;}await window.music.saveSong({...existing,title:track.title,artist,albumId,tier,rank:rank.value?Number(rank.value):null});}
   songLibrary=await window.music.songs();renderSongs();if($('#editor').open)renderTracks();dialog.close();toast(tier==='none'?'Removed from song collections':tier==='alltime'?'Saved to all-time greats':'Saved to honorable mentions');
  }catch(e){status.textContent=window.musicFeedback.message(e);}finally{save.disabled=cancel.disabled=false;}};
  dialog.oncancel=e=>{if(save.disabled)e.preventDefault();};dialog.showModal();
 };
 let cleanup=null;
 window.musicTrackMenu=async(track,index,anchor,toggle)=>{
  const albumId=editing,title=track.title,artist=track.artist||form.elements.artist.value,album=form.elements.album.value;
  const playTarget={type:'track',title,artist,album,albumId,catalogId:track.catalogId};
  const intent=await window.musicServices.action(playTarget);
  const entries=[['play',window.musicServices.wording(intent,playTarget)],['lyrics','Lyrics'],null,['details','Score and notes'],['favorite',isAlbumFavorite(track)?'Remove album favorite':'Favorite on this album'],['collection','Song collection…'],null,['copy','Copy song and artist']];
  async function run(action){if(editing!==albumId||!anchor.isConnected)return;try{if(action==='play')await window.musicSpotify.play(playTarget);if(action==='details')toggle();if(action==='lyrics')window.musicLyrics.open({title,artist,album});if(action==='collection')await window.musicTrackCollection(track);if(action==='favorite')anchor.closest('.track-row').querySelector('.track-mark').click();if(action==='copy'&&!window.music.contextMenu)await navigator.clipboard.writeText(title+' — '+artist);}catch(e){toast(window.musicFeedback.message(e));}}
  if(window.music.contextMenu){const action=await window.music.contextMenu('track',title+' — '+artist,{intent,favorite:isAlbumFavorite(track)});if(action)await run(action);return;}
  cleanup?.();const menu=el('div',null,'track-action-menu');menu.setAttribute('role','menu');anchor.closest('.track-row').append(menu);const controller=new AbortController();cleanup=()=>{controller.abort();menu.remove();};
  for(const entry of entries){if(!entry){const line=el('hr');line.setAttribute('role','separator');menu.append(line);continue;}const [action,label]=entry,b=el('button',label);b.type='button';b.setAttribute('role','menuitem');b.onclick=()=>{cleanup();run(action);};menu.append(b);}
  menu.querySelector('button').focus();document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target)&&e.target!==anchor)cleanup();},{signal:controller.signal});menu.onkeydown=e=>{if(e.key==='Escape'){cleanup();anchor.focus();}if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();const items=[...menu.querySelectorAll('button')],i=items.indexOf(document.activeElement);items[e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();}};
 };
})();
