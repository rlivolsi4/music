// Browse the current cabinet order without closing the album sheet.
(()=>{
 const editor=document.querySelector('#editor'),actions=editor.querySelector('.album-window-actions');
 const bar=document.createElement('div');bar.className='album-navigation';bar.setAttribute('role','group');bar.setAttribute('aria-label','Browse albums');
 const previous=document.createElement('button'),next=document.createElement('button'),position=document.createElement('span');position.className='album-navigation-position';
 for(const [button,label,key,glyph]of [[previous,'Previous album','ArrowLeft','‹'],[next,'Next album','ArrowRight','›']]){button.type='button';button.textContent=glyph;button.title=label+' · '+(key==='ArrowLeft'?'←':'→');button.setAttribute('aria-label',label);button.setAttribute('aria-keyshortcuts',key);}
 bar.append(previous,position,next);actions.prepend(bar);let order=[],navigating=false;
 function paint(){const index=order.indexOf(editing);bar.hidden=!editing||order.length<2;previous.disabled=index<=0;next.disabled=index<0||index>=order.length-1;position.textContent=index<0?'':`${index+1} / ${order.length}`;}
 const originalOpen=open;
 open=function(album){
  if(!navigating){const cabinetIds=[...document.querySelectorAll('#library .card')].map(n=>Number(n.dataset.contextAlbum));order=!document.querySelector('#albums-page').hidden&&cabinetIds.includes(album?.id)?cabinetIds:[...albums].sort((a,b)=>compareAlbums(a,b,document.querySelector('#sort').value)).map(a=>a.id);}
  originalOpen(album);paint();
 };
 function move(direction){if(!editing||!editor.open)return;const index=order.indexOf(editing),target=albums.find(a=>a.id===order[index+direction]);if(index<0||!target)return;if(window.musicPolish?.isDirty('album')){toast('Save or discard your edits before browsing to another album.');return;}if(document.querySelector('#save').disabled){toast('Wait for this album to finish saving.');return;}
  const expanded=editor.classList.contains('album-expanded');navigating=true;try{open(target);editor.classList.toggle('album-expanded',expanded);document.querySelector('#expand-album').setAttribute('aria-pressed',String(expanded));previous.disabled?next.focus({preventScroll:true}):previous.focus({preventScroll:true});}finally{navigating=false;}
 }
 previous.onclick=()=>move(-1);next.onclick=()=>move(1);
 document.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight'].includes(event.key)||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||event.repeat||!editor.open)return;const target=event.target instanceof Element?event.target:document.activeElement;if(target?.closest('input,textarea,select,[contenteditable]:not([contenteditable=false]),[role=slider],[role=menu]'))return;if([...document.querySelectorAll('dialog[open]')].some(d=>d!==editor))return;event.preventDefault();move(event.key==='ArrowLeft'?-1:1);});
})();
