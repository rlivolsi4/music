// Both views share the same nodes so changing density keeps focus and decoded covers.
const cabinet=(()=>{
 const grid=document.getElementById('library'),slider=document.getElementById('cabinet-density');
 const compare=document.getElementById('compare-albums'),prompt=document.getElementById('cabinet-prompt');
 const moves=new Set();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let preferred=5,columns=0,frame=0,comparing=false,first=null;
 try{const saved=Number(localStorage.getItem('sonically.cabinet.columns'));if(Number.isInteger(saved)&&saved>=4&&saved<=7)preferred=saved}catch{}
 function visible(){
  const rects=new Map();
  for(const item of grid.querySelectorAll(".cabinet-item")){
   const r=item.getBoundingClientRect();
   if(r.bottom>-150&&r.top<innerHeight+150)rects.set(item,r);
  }
  return rects;
 }
 function layout(animate=false){
  const width=grid.clientWidth;
  if(!width)return;
  const max=Math.max(2,Math.min(7,Math.floor((width+18)/170)));
  const n=Math.min(preferred,max);
  slider.parentElement.hidden=max<=4;
  slider.max=Math.max(4,max);
  if(!slider.matches(':active'))slider.value=n;
  slider.title=n+' albums per row';slider.setAttribute('aria-valuetext',slider.title);
  if(n===columns)return;
  const before=animate&&columns&&!reduced.matches?visible():null;
  columns=n;
  grid.style.setProperty('--cabinet-columns',n);
  grid.dataset.columns=n;
  grid.style.setProperty('--shelf-span','calc('+n+'00% + '+(18*n)+'px)');
  if(!before)return;
  for(const move of moves)move.cancel();
  moves.clear();
  const anchor=[...before].find(([,r])=>r.top>=50);
  if(anchor&&grid.getBoundingClientRect().top<0){
   window.scrollBy({top:anchor[0].getBoundingClientRect().top-anchor[1].top,behavior:'instant'});
  }
  const after=visible();
  for(const [item,to] of after){
   const from=before.get(item);
   const start=from?{transform:'translate('+ (from.left-to.left)+'px,'+(from.top-to.top)+'px) scale('+from.width/to.width+')'}:{opacity:0};
   const move=item.animate([start,{transform:'none',opacity:1}],{duration:250,easing:'cubic-bezier(.22,.75,.22,1)'});
   moves.add(move);
   move.onfinish=()=>moves.delete(move);
  }
 }
 slider.oninput=()=>{
  preferred=slider.valueAsNumber;
  cancelAnimationFrame(frame);
  layout(true);
 };
 slider.onchange=()=>{try{localStorage.setItem('sonically.cabinet.columns',String(preferred))}catch{}};
 let lastWidth=0;
 new ResizeObserver(([entry])=>{
  if(entry.contentRect.width===lastWidth)return;
  lastWidth=entry.contentRect.width;
  cancelAnimationFrame(frame);
  frame=requestAnimationFrame(()=>layout());
 }).observe(grid);
 function sync(){
  if(comparing&&albums.length<2)return cancel();
  if(first&&!albums.some(a=>a.id===first.id))first=null;
  grid.classList.toggle('comparing',comparing);
  compare.setAttribute('aria-pressed',String(comparing));
  compare.textContent=comparing?'Cancel':'Compare';
  prompt.hidden=!comparing;
  prompt.textContent=!comparing?'':first?'Compare '+first.album+' with another record':'Choose two records to compare';
  for(const card of grid.querySelectorAll(comparing?'.card':'.card[aria-pressed]')){
   if(comparing)card.setAttribute('aria-pressed',String(Number(card.dataset.contextAlbum)===first?.id));
   else card.removeAttribute('aria-pressed');
  }
 }
 function cancel(){if(comparing){comparing=false;first=null;sync()}}
 compare.onclick=()=>{if(comparing)cancel();else{comparing=true;sync()}};
 document.addEventListener('keydown',e=>{
  if(comparing&&e.key==='Escape'&&!document.querySelector('dialog[open]')){cancel();compare.focus({preventScroll:true})}
 });
 function wrap(card,album){
  const item=document.createElement('div'),actions=document.createElement('div');
  item.className='cabinet-item';actions.className='cabinet-actions';
  card.onclick=()=>{
   if(!comparing)return open(album);
   if(!first||first.id===album.id){first=first?null:album;sync();return}
   const id=first.id;cancel();cabinet.onCompare(id,album.id);
  };
  const play=document.createElement('button'),queue=document.createElement('button');
  play.type=queue.type='button';
  const target={type:'album',albumId:album.id,album:album.album,artist:album.artist};
  play.setAttribute('aria-label','Listen to '+album.album);
  play.onclick=()=>window.musicSpotify.play(target);
  queue.innerHTML='<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M2 4h16M2 9h8M2 14h5M14 10v8M10 14h8"/></svg>';
  function refresh(){
   const current=listeningState.current===album.id,queued=listeningState.next.includes(album.id);
   queue.disabled=current||queued;
   queue.title=(current?'On turntable':queued?'Already in Up next':'Add to Up next')+' — '+album.album;
   queue.setAttribute('aria-label',queue.title);
   if(!play.playBinding)window.musicServices.bind(play,target,'icon');
  }
  const prepare=()=>{if(!comparing)refresh()};
  item.addEventListener('pointerenter',prepare);
  item.addEventListener('focusin',prepare);
  queue.onclick=async()=>{
   queue.disabled=true;
   try{await changeListening(album.id,'next');toast('Added to Up next')}
   catch(e){toast(e.message)}
   finally{refresh()}
  };
  actions.append(play,queue);item.append(card,actions);
  // The ledge belongs to the grid slot and stays level while sleeves move.
  const slot=document.createElement('div');
  slot.className='cabinet-slot';
  slot.append(item);
  return slot;
 }
 return {wrap,sync,cancel};
})();
