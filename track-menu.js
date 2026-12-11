// Track actions share the existing Songs collection and album favorite controls.
(()=>{
 window.musicTrackCollection=async(track,tier)=>{if(!editing){toast('Save the album first, then add its songs.');return;}const artist=track.artist||form.elements.artist.value;
  const existing=songForTrack(track)||songLibrary.find(s=>songKey(s.title)===songKey(track.title)&&normalizeSong(s.artist)===normalizeSong(artist));
  if(existing?.tier===tier){openSong(existing);return;}
  if(tier==='honorable'){openSong(existing||{title:track.title,artist,albumId:editing,tier});return;}
  if(existing?.tier==='favorite'&&existing.albumId===editing){const overrides=await window.music.setAlbumFavorite(editing,songKey(track.title),isAlbumFavorite(track));albumFavoriteOverrides=overrides;const a=albums.find(a=>a.id===editing);if(a)a.albumFavoriteOverrides=overrides;}
  await window.music.saveSong({...existing,title:track.title,artist,albumId:editing,tier});songLibrary=await window.music.songs();renderSongs();if($('#editor').open)renderTracks();toast('Added to all-time greats');
 };
 let fallback=null,cleanup=null;
 window.musicTrackMenu=async(track,index,anchor,toggle)=>{const albumId=editing,title=track.title,artist=track.artist||form.elements.artist.value,album=form.elements.album.value;
  const entries=[['play',window.musicServices.label()],['details','Score & notes'],['alltime',songForTrack(track)?.tier==='alltime'?'Edit all-time great…':'Add to all-time greats'],['honorable','Honorable mention…'],['lyrics','Lyrics']];
  async function run(action){if(editing!==albumId||!anchor.isConnected)return;try{if(action==='play')await window.musicSpotify.play({type:'track',title,artist,album,albumId});if(action==='details')toggle();if(action==='lyrics')window.musicLyrics.open({title,artist,album});if(['alltime','honorable'].includes(action))await window.musicTrackCollection(track,action);if(action==='favorite')anchor.closest('.track-row').querySelector('.track-mark').click();}catch(e){toast(window.musicFeedback.message(e));}}
  if(window.music.contextMenu){const action=await window.music.contextMenu(songForTrack(track)?.tier==='alltime'?'trackGreat':'track',title+' — '+artist);if(action)await run(action);return;}
  cleanup?.();const menu=document.createElement('div');menu.className='track-action-menu';menu.setAttribute('role','menu');anchor.closest('.track-row').append(menu);fallback=menu;
  const controller=new AbortController();cleanup=()=>{controller.abort();menu.remove();if(fallback===menu)fallback=null;};
  for(const [action,label]of entries){const b=document.createElement('button');b.type='button';b.setAttribute('role','menuitem');b.textContent=label;b.onclick=()=>{cleanup();run(action);};menu.append(b);}
  menu.firstChild.focus();document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target)&&e.target!==anchor)cleanup();},{signal:controller.signal});menu.onkeydown=e=>{if(e.key==='Escape'){cleanup();anchor.focus();}if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const items=[...menu.children],i=items.indexOf(document.activeElement);items[(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();}};
 };
})();
