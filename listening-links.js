// Public listening actions open external pages; there is no playback connection.
(()=>{
 const $=s=>document.querySelector(s),album=()=>({type:'album',albumId:editing,album:form.elements.album.value.trim(),artist:form.elements.artist.value.trim()}),song=()=>{const id=Number(songForm.elements.albumId.value)||null,a=albums.find(a=>a.id===id);return {type:'track',albumId:id,album:a?.album||songForm.elements.albumTitle.value.trim(),title:songForm.elements.title.value.trim(),artist:songForm.elements.artist.value.trim()};};
 const play=(value,choose=false)=>choose?window.musicServices.edit(value):window.musicServices.open(value);
 for(const [kind,target]of [['album',album],['song',song]]){for(const action of ['play','open'])$('#spotify-'+kind+'-'+action).onclick=()=>play(target());$('#spotify-'+kind+'-change').onclick=()=>play(target(),true);}
 window.musicSpotify={play,open:target=>window.musicServices.open(target),getState:()=>({connected:false,playing:false,item:null})};
})();
