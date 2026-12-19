// Native shortcuts supplement the existing left-click controls.
(()=>{
 let opening=false;
 async function show(node){if(opening||!window.music.contextMenu)return;let kind,value,album;
  if(node.matches('[data-context-album]')){kind='album';album=albums.find(a=>a.id===Number(node.dataset.contextAlbum));value=album;}
  else if(node.matches('[data-context-song]')){kind='song';value=songLibrary.find(s=>s.id===Number(node.dataset.contextSong));album=value&&linkedAlbum(value);}
  else {kind='track';const index=Number(node.dataset.contextTrack),t=albumTracks[index]||songLibrary.filter(s=>s.albumId===editing)[index];if(!t)return;value={...t,artist:t.artist||form.elements.artist.value,album:form.elements.album.value,albumId:editing};}
  if(!value)return;opening=true;try{
   const destination=kind==='album'?{type:'album',albumId:album.id,album:album.album,artist:album.artist}:{type:'track',title:value.title,artist:value.artist,album:album?.album||value.album||value.albumTitle||'',albumId:album?.id||value.albumId,catalogId:value.catalogId};
   const intent=await window.musicServices.action(destination);
   const action=await window.music.contextMenu(kind,(value.title||value.album)+' — '+value.artist,{intent,favorite:kind==='track'&&isAlbumFavorite(value)});if(!action||action==='copy')return;
   if(kind==='album'){if(!albums.some(a=>a.id===album.id))return;if(action==='open')open(album);if(action==='edit'){open(album);selectAlbumTab('review');}if(action==='room')window.musicListeningRoom.open(album);if(action==='next')await changeListening(album.id,'next');if(action==='play')await window.musicSpotify.play({type:'album',albumId:album.id,album:album.album,artist:album.artist});}
   else {const target={...value,type:'track',album:album?.album||value.album||value.albumTitle||'',albumId:album?.id||value.albumId};if(action==='play')await window.musicSpotify.play(target);if(action==='lyrics')window.musicLyrics.open(target);if(action==='edit')openSong(value);if(action==='favorite'&&node.isConnected)node.querySelector('.track-mark')?.click();if(action==='collection')await window.musicTrackCollection(value);if(action==='details'&&node.isConnected)node.querySelector('.track-note-button')?.openTrackDetails?.();}
  }catch(error){toast(window.musicFeedback.message(error));}finally{opening=false;}
 }
 const selector='[data-context-album],[data-context-song],[data-context-track]';
 document.addEventListener('contextmenu',event=>{if(event.target.closest('input,textarea,select,[contenteditable=true]')||getSelection()?.toString())return;const node=event.target.closest(selector);if(node&&window.music.contextMenu){event.preventDefault();show(node);}});
 document.addEventListener('keydown',event=>{if(event.key==='F10'&&event.shiftKey){const node=document.activeElement?.closest(selector);if(node){event.preventDefault();show(node);}}});
})();
