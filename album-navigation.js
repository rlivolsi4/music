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
 function move(direction){if(!editing||!editor.open)return;if(document.querySelector('#journal:not([hidden]) #inline-ratings:not([hidden])'))return;const index=order.indexOf(editing),target=albums.find(a=>a.id===order[index+direction]);if(index<0||!target)return;if(window.musicPolish?.isDirty('album')){toast('Save or discard your edits before browsing to another album.');return;}if(document.querySelector('#save').disabled){toast('Wait for this album to finish saving.');return;}
  const expanded=editor.classList.contains('album-expanded');navigating=true;try{open(target);editor.classList.toggle('album-expanded',expanded);document.querySelector('#expand-album').setAttribute('aria-pressed',String(expanded));previous.disabled?next.focus({preventScroll:true}):previous.focus({preventScroll:true});}finally{navigating=false;}
 }
 previous.onclick=()=>move(-1);next.onclick=()=>move(1);
 document.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight'].includes(event.key)||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||event.repeat||!editor.open)return;const target=event.target instanceof Element?event.target:document.activeElement;if(target?.closest('input,textarea,select,[contenteditable]:not([contenteditable=false]),[role=slider],[role=menu]'))return;if([...document.querySelectorAll('dialog[open]')].some(d=>d!==editor))return;event.preventDefault();move(event.key==='ArrowLeft'?-1:1);});
})();

// Expanded album journal. Move live fields so both layouts share a single draft.
(()=>{
 const editor=document.querySelector('#editor'),scroll=editor.querySelector('.sheet-scroll');
 const el=id=>document.getElementById(id),root=document.createElement('div');
 root.id='journal';root.hidden=true;scroll.prepend(root);
 root.innerHTML=`
 <div class="j-left"><div id="j-art"></div><h1 id="j-title"></h1><div id="j-artist"></div><div id="j-meta"></div><div id="j-listen"></div>
 <div class="j-score"><div><small id="j-score-label">YOUR SCORE</small><div id="j-rank"></div></div><div><b id="j-value" aria-live="polite"></b> <span id="j-unit">/ 10</span></div></div>
 <div id="j-bars"></div><section id="inline-ratings" aria-label="Edit ratings" hidden><div id="j-sliders"></div>

 <div class="j-actions" id="j-edit" hidden><button type="button" class="j-main">Apply</button><button type="button">Cancel</button><button type="button">Clear all</button></div></section><div class="j-actions" id="j-actions"></div>
 </div>
 <div class="j-right"><div class="j-top"><div id="j-tabs"><button type="button">Notes &amp; review</button><button type="button">Tracklist</button></div></div>
 <div id="j-context"></div><div id="j-details"></div>
 <div id="j-notes"><div class="j-review-top"><h2>Liner notes</h2><div id="j-favorite"></div></div><div id="j-copy"></div><div id="j-write"></div></div>
 <div id="j-tracks"></div></div>`;
 const tabs=[...el('j-tabs').children],buttons=el('j-edit').children;
 let active=false,track=false,writing=false,snapshot=null,anchors=[],lastId;
 const fields=()=>[...labels.map((_,i)=>form.elements['r'+i]),form.elements.personalConnection];
 function move(node,target){
  const mark=document.createComment('journal');node.before(mark);anchors.push([node,mark]);target.append(node)
 }
 function mount(){
  for(const [sel,id] of Object.entries({'#cover-preview':'j-art','#rating-overview':'j-bars','#connection-overview':'j-bars','#ratings':'j-sliders','#edit-ratings':'j-actions','#compare-current':'j-actions','.spotify-album-actions':'j-listen','.listening-choice':'j-listen','#listening-context':'j-context','#album-details':'j-details','#review-panel':'j-write','#tracks-panel':'j-tracks'})){
   const node=editor.querySelector(sel);if(node)move(node,el(id))
  }
  move(el('edit-review'),root.querySelector('.j-review-top'));
  move(el('album-save-state'),root.querySelector('.j-top'));
  for(const sel of ['.identity-fields','.metadata-line','#catalog-results']){
   const node=editor.querySelector(sel);if(node){move(node,el('album-details'));el('album-details').querySelector('.fields').before(node)}
  }
  move(el('error'),el('form'));el('form').querySelector('.sheet-top').after(el('error'));
  const menu=el('album-options').querySelector('.album-options-menu');
  move(el('delete'),menu);
 }
 function score(){
  if(!active)return;
  el('j-value').textContent=el('overview-score').textContent;
  el('j-unit').hidden=el('overview-unit').hidden;
  el('j-rank').textContent=el('overview-rank').textContent;
  el('j-score-label').textContent=snapshot?'EDITING SCORE':'YOUR SCORE';

 }
 function nowPlaying(){
  if(!active)return;
  const item=window.musicSpotify?.getState()?.item;
  const current=item&&window.musicPlaybackContext?.sameAlbum({album:form.elements.album.value,artist:form.elements.artist.value},item);
  const clean=s=>String(s||'').normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
  const name=current?clean(item.title):'';
  for(const row of el('tracklist').children)row.classList.toggle('j-current',!!name&&clean(row.querySelector('.track-title')?.textContent)===name)
 }
 let playingKey='';
 document.addEventListener('musicbook-playback',e=>{
  if(!active)return;
  const i=e.detail.item,k=[i?.album,i?.title,i?.artist].join('|');
  if(k!==playingKey){playingKey=k;nowPlaying()}
 });
 function albumRuntime(tracks){
  if(!tracks.length||tracks.some(t=>!Number.isFinite(t.duration)||t.duration<=0))return '';
  const seconds=Math.round(tracks.reduce((total,t)=>total+t.duration,0)/1000);
  const hours=Math.floor(seconds/3600),minutes=Math.floor(seconds/60)%60;
  const pad=n=>String(n).padStart(2,'0');
  return (hours?hours+':'+pad(minutes):minutes)+':'+pad(seconds%60);
 }
 function info(){
  if(!active)return;
  nowPlaying();
  const count=el('tracklist').querySelectorAll('.track-row').length;
  tabs[1].textContent=count?'Tracklist ('+count+')':'Tracklist';
  el('j-title').textContent=form.elements.album.value;
  el('j-artist').textContent=form.elements.artist.value;

  el('j-meta').textContent=[form.elements.year.value,albums.find(a=>a.id===editing)?.label||form.elements.genre.value,count?trackCount(count):'',albumRuntime(albumTracks)].filter(Boolean).join(' · ');
  const favorites=[...el('tracklist').querySelectorAll('.track-row:has(.track-mark.marked) .track-title')].map(n=>n.textContent);
  el('j-favorite').textContent=favorites.length?'♥  '+favorites.slice(0,2).join('  ·  ')+(favorites.length>2?'  +'+(favorites.length-2):''):'';
  el('j-favorite').title=favorites.join(' · ');
  for(const [i,label] of [...el('listening-context').querySelectorAll('label')].entries()){
   if(label.querySelector('svg'))continue;
   const path=['M4 5h16v16H4zM4 10h16M8 3v4M16 3v4','M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M5 12a7 7 0 0 1 7-7','M10 3Q10 12 2 13Q10 14 10 22Q11 14 19 13Q11 12 10 3ZM19 2v6M16 5h6'][i];
   label.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="'+path+'"/></svg>');
  }
  el('listening-format').options[0].textContent='Choose format';
  const date=form.elements.lastListenedOn;
  date.parentElement.classList.toggle('j-empty',!date.value);
 }
 function readNote(){
  const target=el('j-copy'),text=form.elements.notes.value.trim();
  target.replaceChildren();
  if(!text){target.textContent='No notes yet.';return}
  const quote=text.match(/^(?:>\s+(.+)|[“"](.+?)[”"])(?:\n+|$)/);
  if(quote){
   const block=document.createElement('blockquote');window.musicReviewFormat.render(block,'“'+(quote[1]||quote[2])+'”',notesFormat);target.append(block)
  }
  const body=document.createElement('div');window.musicReviewFormat.render(body,text.slice(quote?.[0].length||0),notesFormat);target.append(body);
  const titles=albumTracks.map(t=>t.title).filter(t=>t?.length>=4).sort((a,b)=>b.length-a.length);
  if(titles.length){
   const pattern=new RegExp('('+titles.map(t=>t.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,'\\$&')).join('|')+')','gi');
   const walker=document.createTreeWalker(body,NodeFilter.SHOW_TEXT),nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
   for(const n of nodes)n.replaceWith(...n.data.split(pattern).map((part,i)=>{if(!(i%2))return part;const tag=document.createElement('span');tag.textContent=part;tag.className='j-mention';return tag}))
  }
 }
 function view(){
  if(!active)return;
  tabs.forEach((t,i)=>t.setAttribute('aria-pressed',String(i===Number(track))));
  el('j-context').hidden=track;el('j-notes').hidden=track;el('j-tracks').hidden=!track;
  showRatings();
  el('j-write').hidden=!writing;el('j-copy').hidden=writing;
  el('edit-review').textContent=writing?'Finish writing':'Edit notes';
  el('review-panel').hidden=!writing;el('rating-overview').hidden=false;el('connection-overview').hidden=false;
  if(!writing)readNote();info()
 }
 function reset(){
  snapshot=null;writing=false;track=false;lastId=editing;
  for(const c of root.children)c.scrollTop=0;
  view();light()
 }
 function sync(){
  const next=editor.open&&editor.classList.contains('album-expanded')&&editing!=null;
  if(next!==active){
   active=next;editor.classList.toggle('journal-mode',active);root.hidden=!active;
   if(active){mount();reset()}
   else{
    for(const [node,mark] of anchors.reverse())mark.replaceWith(node);
    anchors=[];el('listening-context').querySelectorAll('label>svg').forEach(svg=>svg.remove());el('listening-format').options[0].textContent='Not specified';el('edit-review').textContent='Edit notes';
    if(editor.open&&editing!=null)selectAlbumTab(writing||snapshot?'review':'tracks')
   }
  }else if(active&&lastId!==editing)reset()
 }
 function light(){
  if(!active)return;
  const img=el('cover-preview').querySelector('img');
  editor.style.removeProperty('--journal-lights');
  if(!img?.naturalWidth)return;
  try{
   const canvas=document.createElement('canvas');canvas.width=canvas.height=40;
   const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,40,40);
   const {colors}=sonicColor.sample(ctx.getImageData(0,0,40,40).data,true);
   if(!colors.length)return;
   const first=colors[0];
   const second=colors.find(c=>{
    const d=Math.abs(c.H-first.H);
    return d>35&&d<325&&c.weight>first.weight*.16;
   })||first;
   editor.style.setProperty('--journal-lights',
    'radial-gradient(ellipse 38% 52% at 23% 19%,oklch(65% .16 '+first.H+' / .22),transparent 98%),'+
    'radial-gradient(ellipse 32% 40% at 30% 33%,oklch(65% .135 '+second.H+' / .11),transparent)');
  }catch{ /* Keep the skin background for inaccessible artwork. */ }
 }
 tabs.forEach((t,i)=>t.onclick=()=>{track=!!i;view();root.querySelector('.j-right').scrollTop=0});
 function override(id,fn){const node=el(id),original=node.onclick;node.onclick=function(e){if(!active)return original?.call(this,e);fn()}}
 const panel=el('inline-ratings'),edit=el('edit-ratings');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 edit.setAttribute('aria-controls',panel.id);
 function showRatings(){
  const opened=!!snapshot;
  el('j-bars').hidden=el('j-actions').hidden=opened;
  panel.hidden=el('j-edit').hidden=!opened;
  edit.setAttribute('aria-expanded',String(opened));
  score();
 }
 function beginRatings(){
  snapshot??=fields().map(n=>n.value);
  showRatings();
  const column=panel.parentElement;
  const extra=panel.getBoundingClientRect().bottom-column.getBoundingClientRect().bottom+12;
  if(extra>0)column.scrollBy({top:extra,behavior:reduced.matches?'instant':'smooth'});
  el('rating-slider-0').focus({preventScroll:true});
 }
 function finishRatings(){
  snapshot=null;showRatings();edit.focus({preventScroll:true});
 }
 override('edit-ratings',beginRatings);
 override('edit-review',()=>{writing=!writing;view();if(writing)form.elements.notes.focus({preventScroll:true});if(writing)el("j-notes").scrollIntoView({block:"nearest"})});
 panel.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();buttons[0].click()}
 });
 editor.addEventListener('cancel',e=>{
  if(active&&snapshot){e.preventDefault();e.stopImmediatePropagation();buttons[1].click()}
 },true);
 // A successful in-place save commits the live rating draft as well.
 form.addEventListener('ratings-saved',()=>{if(active&&snapshot){snapshot=null;showRatings()}});
 buttons[0].onclick=()=>{
  if(fields().some(field=>!field.reportValidity()))return;
  finishRatings()
 };
 function setValues(values){
  fields().forEach((n,i)=>{n.value=values[i];el(i===5?'connection-slider':'rating-slider-'+i).value=n.value||0});
  updateStatus();window.musicPolish?.changed()
 }
 buttons[1].onclick=()=>{setValues(snapshot);finishRatings()};
 buttons[2].onclick=()=>{setValues(fields().map(()=>''));score()};
 root.addEventListener('input',e=>{if(!e.target.closest('#ratings')&&e.target!==form.elements.notes)info()});
 root.addEventListener('change',e=>{if(!e.target.closest('#ratings'))info()});
 el('review-notes').setAttribute('aria-description','Start your notes with a quoted paragraph or > followed by a space for a pull quote.');
 el('find-tracks').addEventListener('click',()=>{if(active){el('album-details').hidden=false;el('edit-album-details').setAttribute('aria-expanded','true');el('album-details').scrollIntoView({block:'nearest'})}});
 new MutationObserver(()=>{if(active&&el('catalog-results').childElementCount)el('album-details').hidden=false}).observe(el('catalog-results'),{childList:true});
 el('album-details-done').addEventListener('click',()=>{if(active)root.querySelector('.j-right').scrollTop=0});
 
 root.addEventListener('load',e=>{if(el('cover-preview').contains(e.target))light()},true);
 new MutationObserver(sync).observe(editor,{attributes:true,attributeFilter:['class','open']});
 new MutationObserver(()=>{sync();score()}).observe(el('overview-score'),{childList:true});
 new MutationObserver(()=>{sync();info()}).observe(el('tracklist'),{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed']});
 form.addEventListener('invalid',event=>{if(!active)return;if(event.target.closest('#ratings')){if(!snapshot)beginRatings()}else if(event.target.closest('#album-details'))el('album-details').hidden=false},true);
})();
