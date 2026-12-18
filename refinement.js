// Return to the same Listening Room tab only after the editor actually closes.
(()=>{
 const editor=document.getElementById('editor'),room=document.getElementById('listening-view');
 window.openRoomRecord=(album,returnToRoom)=>{
  room.close();
  open(album);
  editor.addEventListener('close',()=>{
   if(!editor.open&&!room.open&&editing===album.id&&albums.some(a=>a.id===album.id))returnToRoom();
  },{once:true});
 };
})();
