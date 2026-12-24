const artistEditions=(()=>{
 const page=document.getElementById('songs-page'),list=document.getElementById('songs-list'),tools=document.getElementById('edition-tools');
 const motion=document.getElementById('edition-motion'),jump=document.getElementById('edition-jump'),filter=document.getElementById('song-filter'),search=document.getElementById('song-search');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'),preference='sonically.songs.motion';
 let enabled=true,frame=0,sections=[],destinations=[];
 try{
  if(!localStorage.getItem(preference+'.initialized')){
   localStorage.setItem(preference,'on');localStorage.setItem(preference+'.initialized','yes');
  }
  enabled=localStorage.getItem(preference)!=='off';
 }catch{}
 const setting=document.createElement('label');
 setting.className='appearance-surprises';
 setting.innerHTML='<span><strong>Song motion</strong><small>Animate artwork and titles as you scroll through Songs.</small></span><input type="checkbox" id="song-motion-setting" role="switch">';
 document.getElementById('album-atmosphere-toggle').closest('label').after(setting);
 const toggle=setting.querySelector('input');
 const moves=()=>enabled&&!reduce.matches;
 // Track the visible artists and a buffer for scrolling in either direction.
 const nearby=new Set();
 const visibility=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(isIntersecting)nearby.add(target);else nearby.delete(target);
  }
  schedule();
 },{rootMargin:'480px 0px'});
 function update(){
  frame=0;if(page.hidden)return;
  const h=innerHeight,range=document.documentElement.scrollHeight-h;
  const active=[...nearby],moving=moves();
  const positions=moving?active.map(el=>el.getBoundingClientRect().top):[];
  document.getElementById('edition-progress').style.transform='scaleX('+(range>0?Math.min(1,Math.max(0,scrollY/range)):0)+')';
  active.forEach((el,i)=>{
   const y=positions[i],hero=el.classList.contains('edition-lead');
   const f=moving&&!el.matches(':focus-within')&&!hero?Math.min(1,Math.max(0,(y-h*.64)/(h*.36))):0;
   const amount=hero?(moving?Math.max(0,Math.min(32,scrollY*.09)):0):f*31;
   if(el._motion===amount)return;
   el._motion=amount;
   const [cover,copy]=el.children;
   cover.style.transform=f?'translateY('+f*21+'px) scale('+(1-f*.045)+')':'';
   copy.style.transform=amount?'translateY('+amount+'px)':'';
   copy.style.opacity=1-f*f*.55;cover.style.opacity=1-f*f*.3;
  });
 }
 function schedule(){if(!page.hidden&&!frame)frame=requestAnimationFrame(update)}
 function sync(){
  toggle.checked=enabled;toggle.disabled=reduce.matches;
  setting.querySelector('small').textContent=reduce.matches?'Paused while Reduce Motion is on in macOS.':'Animate artwork and titles as you scroll through Songs.';
  motion.disabled=reduce.matches;motion.textContent=reduce.matches?'Reduced motion':enabled?'Motion on':'Motion off';
  motion.setAttribute('aria-pressed',String(moves()));motion.title=reduce.matches?'Reduce Motion is enabled in macOS':'Animate artwork and titles while scrolling';schedule();
 }
 motion.onclick=()=>{enabled=!enabled;try{localStorage.setItem(preference,enabled?'on':'off')}catch{}sync()};
 toggle.onchange=()=>motion.click();reduce.addEventListener('change',sync);sync();
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);
 new ResizeObserver(schedule).observe(list);
 list.addEventListener('focusin',schedule);list.addEventListener('focusout',schedule);
 jump.onchange=()=>{
  const target=destinations[jump.selectedIndex-2],behavior=moves()?'smooth':'instant';
  if(target)target.scrollIntoView({behavior,block:'start'});else window.scrollTo({top:0,behavior});
  jump.selectedIndex=0;
 };
 for(const field of [filter,search])field.addEventListener('input',()=>window.scrollTo({top:0,behavior:'instant'}));
 function node(tag,cls,text){const e=document.createElement(tag);e.className=cls;if(text!=null)e.textContent=text;return e}
 function button(cls,label,action){const b=node('button',cls,label);b.type='button';b.onclick=action;return b}
 const drafts=new Map();
 function reflection(s,record,trigger){
  const box=node('div','edition-note'),track=record?.tracks?.find(t=>songKey(t.title)===songKey(s.title));
  const item={artist:s.artist,title:s.title},key=JSON.stringify([s.id,track?record.id:null,s.artist,s.title]);
  const read=async()=>track?window.music.albumTrackDetails(record.id,track.title):{notes:await window.music.songNote(item)};
  box.hidden=true;box.id='reflection-'+s.id;trigger.setAttribute('aria-controls',box.id);
  function toggle(show){box.hidden=!show;trigger.setAttribute('aria-expanded',String(show));trigger.textContent=show?'Close':drafts.has(key)?'Draft':'Reflect'}
  toggle(false);
  trigger.onclick=async()=>{
   if(!box.hidden){toggle(false);return}
   toggle(true);box.textContent='Loading notes…';
   try{
    const state=drafts.get(key)||{initial:await read()};
    if(!box.isConnected||box.hidden)return;
    const field=node('textarea','edition-text'),status=node('span','edition-status'),actions=node('div','edition-actions');
    field.maxLength=10000;field.placeholder='What does this song bring back?';field.setAttribute('aria-label','Song notes for '+s.title);
    field.value=state.text??state.initial.notes;status.setAttribute('role','status');
    const save=button('edition-save','Save notes',async()=>{
     save.disabled=field.disabled=discard.disabled=trigger.disabled=true;status.textContent='Saving…';
     try{
      if(track){
       const value=await window.music.saveAlbumTrackDetails(record.id,track.title,{notes:field.value,rating:state.initial.rating},state.initial);
       const a=albums.find(a=>a.id===record.id),k=songKey(track.title);
       if(a){a.trackNotes={...a.trackNotes};if(value.notes)a.trackNotes[k]=value.notes;else delete a.trackNotes[k]}
       state.initial=value;
      }else{
       if((await read()).notes!==state.initial.notes)throw Error('Notes changed elsewhere. Copy your draft before reloading.');
       state.initial={notes:await window.music.saveSongNote(item,field.value)};
      }
      drafts.delete(key);status.textContent='Saved';discard.hidden=true;
     }catch(e){status.textContent=e.message;save.disabled=false}
     finally{field.disabled=discard.disabled=trigger.disabled=false;field.focus({preventScroll:true})}
    });
    const discard=button('edition-discard','Discard draft',()=>{drafts.delete(key);toggle(false);trigger.focus()});
    field.oninput=()=>{
     const dirty=field.value!==state.initial.notes;
     if(dirty){state.text=field.value;drafts.set(key,state)}else drafts.delete(key);
     save.disabled=discard.hidden=!dirty;status.textContent=dirty?'Unsaved changes':'';
    };
    field.onkeydown=e=>{if(e.metaKey&&e.key.toLowerCase()==='s'){e.preventDefault();save.click()}if(e.key==='Escape'){toggle(false);trigger.focus()}};
    field.oninput();actions.append(status,discard,save);box.replaceChildren(field,actions);
    field.focus({preventScroll:true});box.scrollIntoView({block:'nearest',behavior:moves()?'smooth':'instant'});
   }catch(e){box.textContent=e.message}
  };
  return box;
 }
 // Reuse the current DOM on unchanged refreshes, including any open reflection.
 let previous=null;
 function unchanged(q,records){
  if(!previous||previous.query!==q||previous.filter!==filter.value||previous.rows.length!==songLibrary.length)return false;
  return songLibrary.every((s,i)=>{
   const old=previous.rows[i],a=records.get(s.albumId);
   return old.album===a&&old.name===a?.album&&old.cover===a?.coverData&&old.tracks===a?.tracks&&
    old.id===s.id&&old.title===s.title&&old.artist===s.artist&&old.tier===s.tier&&old.rank===s.rank&&
    old.albumId===s.albumId&&old.albumTitle===s.albumTitle;
  });
 }
 function render(){
  const q=search.value.toLowerCase().trim(),tiers=['alltime','honorable'],titles=['All songs','All-time greats','Honorable mentions'];
  const records=new Map(albums.map(a=>[a.id,a])),groups=new Map(),counts=new Map();
  if(unchanged(q,records)){schedule();return}
  const matches=songLibrary.filter(s=>tiers.includes(s.tier)&&(!q||[s.title,s.artist,records.get(s.albumId)?.album||s.albumTitle].join(' ').toLowerCase().includes(q)));
  [...filter.options].forEach((o,i)=>o.textContent=titles[i]+' · '+(i?matches.filter(s=>s.tier===o.value).length:matches.length));
  const songs=matches.filter(s=>filter.value==='all'||filter.value===s.tier).sort((a,b)=>tiers.indexOf(a.tier)-tiers.indexOf(b.tier)||(a.rank??Infinity)-(b.rank??Infinity)||a.title.localeCompare(b.title));
  for(const s of songLibrary)if(s.rank)counts.set(s.tier+s.rank,(counts.get(s.tier+s.rank)||0)+1);
  for(const s of songs){
   const key=s.artist.trim().toLowerCase();
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(s);
  }
  const content=document.createDocumentFragment(),number=s=>String(s.rank).padStart(2,'0');
  jump.replaceChildren(new Option('Jump to…',''),new Option('Top','top'));destinations=[];sections=[];
  function section(rows,lead){
   const first=rows[0],album=records.get(first.albumId);
   const el=node('section','edition-artist'+(lead?' edition-lead':'')),copy=node('div','edition-copy');
   const cover=button('edition-art','',()=>openSong(first));
   cover.setAttribute('aria-label','Edit '+first.title+' by '+first.artist);cover.dataset.contextSong=first.id;
   cover.append(artwork(album||first));el.append(cover,copy);
   if(!lead)copy.append(node('h2','edition-artist-name',first.artist));
   for(const s of rows){
    const record=records.get(s.albumId),row=node('div','edition-track'),body=node('div','edition-info');
    row.dataset.contextSong=s.id;
    if(s.rank){
     const rank=node('em','edition-rank',number(s));rank.title='Rank '+s.rank;
     if(counts.get(s.tier+s.rank)>1)rank.append(node('small','','tie'));
     row.append(rank);
    }
    const title=button('edition-title',s.title,()=>openSong(s));title.setAttribute('aria-label','Edit '+s.title+' by '+s.artist);
    body.append(title);if(lead)body.append(node('p','edition-by',s.artist));
    const link=button('edition-album',record?.album||s.albumTitle||'Link album',()=>record?open(record):openSong(s));
    link.title=record?'Open '+record.album:'Link an album in Edit song';body.append(link);
    if(s.tier==='honorable'&&filter.value==='all')body.append(node('small','edition-mention','Honorable mention'));
    const actions=node('div','edition-actions'),reflect=button('edition-reflect','Reflect');
    const target={type:'track',title:s.title,artist:s.artist,album:record?.album||s.albumTitle||'',albumId:record?.id||null};
    const lyrics=button('edition-lyrics','Lyrics',()=>window.musicLyrics?.open({...s,album:target.album}));
    lyrics.setAttribute('aria-label','Lyrics and notes for '+s.title);
    const play=button('song-play','',()=>window.musicSpotify.play(target));
    window.musicServices.bind(play,target,'icon');
    actions.append(reflect,lyrics,play);body.append(actions);
    row.append(body);copy.append(row,reflection(s,record,reflect));
   }
   content.append(el);sections.push(el);return el;
  }
  for(const rows of groups.values()){
   const s=rows[0],lead=!q&&s.tier==='alltime'&&s.rank===1;
   jump.add(new Option((s.rank?number(s)+' · ':'')+s.artist,String(s.id)));
   destinations.push(section(lead?[s]:rows,lead));
   if(lead&&rows.length>1)section(rows.slice(1),false);
  }
  if(!songs.length)content.append(node('p','edition-empty',q||filter.value!=='all'?'No songs match. Try a different title or collection.':'Add a song to start your list.'));
  visibility.disconnect();nearby.clear();
  list.replaceChildren(content);
  for(const el of sections)visibility.observe(el);
  previous={query:q,filter:filter.value,rows:songLibrary.map(s=>{
   const album=records.get(s.albumId);
   return {...s,album,name:album?.album,cover:album?.coverData,tracks:album?.tracks};
  })};
  schedule();
 }
 return {render};
})();

// Keep edits local to the sheet until the complete order is saved.
(()=>{
 const open=document.createElement('button');
 open.id='rank-songs';open.type='button';open.textContent='Rank songs';
 document.getElementById('add-song').before(open);
 const sheet=document.createElement('dialog');
 sheet.id='rank-sheet';sheet.setAttribute('aria-labelledby','rank-heading');
 sheet.innerHTML=`
  <div class="rank-head"><h2 id="rank-heading">Rank songs</h2><select aria-label="Collection"><option value="alltime">All-time greats</option><option value="honorable">Honorable mentions</option></select></div>
  <p>Drag songs or use the arrows. Use the menu to tie a rank or change collections.</p>
  <div class="rank-list"></div>
  <div class="rank-foot"><button id="rank-undo">Undo</button><span role="status"></span><button id="rank-cancel">Cancel</button><button id="rank-save">Save order</button></div>`;
 document.body.append(sheet);
 const list=sheet.querySelector('.rank-list'),collection=sheet.querySelector('select'),status=sheet.querySelector('[role=status]');
 const undo=sheet.querySelector('#rank-undo'),save=sheet.querySelector('#rank-save'),cancel=sheet.querySelector('#rank-cancel');
 let order=[],history=[],drag=null,busy=false;
 const sorted=()=>order.filter(x=>x.tier===collection.value).sort((a,b)=>(a.rank??Infinity)-(b.rank??Infinity)||a.title.localeCompare(b.title));
 const dirty=()=>order.some(s=>s.tier!==s.beforeTier||s.rank!==s.beforeRank);
 const rankText=n=>String(n).padStart(2,'0');
 function control(text,label,fn){
  const b=document.createElement('button');b.type='button';b.textContent=text;b.title=label;b.setAttribute('aria-label',label);b.onclick=fn;return b;
 }
 function move(s,action,target){
  if(busy||s===target)return;
  history.push({order:order.map(x=>({...x})),tier:collection.value,id:s.id});
  const rows=sorted(),from=rows.indexOf(s),index=rows.indexOf(target),old=s.rank;
  // A tied slot stays occupied when one of its songs moves.
  s.rank=null;
  if(old&&!rows.some(x=>x.rank===old)){
   for(const x of rows)if(x.rank>old)x.rank--;
  }
  if(action==='transfer')s.tier=s.tier==='alltime'?'honorable':'alltime';
  if(action==='tie')s.rank=target.rank;
  if(action==='place'){
   const at=target?.rank?target.rank+(from<index?1:0):rows.reduce((n,x)=>Math.max(n,x.rank||0),0)+1;
   for(const x of rows)if(x.rank>=at)x.rank++;
   s.rank=at;
  }
  const message=s.tier!==collection.value?'Moved to '+(s.tier==='alltime'?'all-time greats':'honorable mentions'):s.rank?'Rank '+s.rank:'Unranked';
  draw(action==='transfer'?rows[from+1]?.id||rows[from-1]?.id:s.id);
  status.textContent=message;
 }
 function draw(focusId){
  const rows=sorted(),ranked=rows.filter(s=>s.rank),counts=new Map();
  for(const s of ranked)counts.set(s.rank,(counts.get(s.rank)||0)+1);
  status.textContent='';save.disabled=!dirty();undo.disabled=!history.length;
  const fragment=document.createDocumentFragment();
  rows.forEach((s,i)=>{
   if(i===ranked.length){
    const heading=document.createElement('h3');heading.textContent='Unranked';fragment.append(heading);
   }
   const row=document.createElement('div');row.className='rank-item';row.dataset.id=s.id;row.draggable=true;row.tabIndex=0;
   const rank=document.createElement('em');rank.textContent=s.rank?rankText(s.rank):'—';
   if(counts.get(s.rank)>1){const tie=document.createElement('small');tie.textContent='tie';rank.append(tie)}
   const name=document.createElement('div'),artist=document.createElement('small');name.className='rank-name';name.textContent=s.title;artist.textContent=s.artist;name.append(artist);
   row.append(rank,artwork(linkedAlbum(s)||s),name);
   const shift=d=>{const other=rows[i+d];if(other?.rank)move(s,'place',other)};
   if(s.rank){
    const up=control('↑','Move '+s.title+' up',()=>shift(-1)),down=control('↓','Move '+s.title+' down',()=>shift(1));
    up.disabled=!i;down.disabled=i===ranked.length-1;row.append(up,down);
   }else{
    const add=control('Rank','Rank '+s.title,()=>move(s,'place'));add.className='rank-add';row.append(add);
   }
   const menu=document.createElement('select');menu.setAttribute('aria-label','More options for '+s.title);menu.title='Change rank or collection';
   menu.add(new Option('•••',''));
   if(i&&ranked.length&&s.rank!==rows[Math.min(i,ranked.length)-1].rank)menu.add(new Option('Tie at '+rows[Math.min(i,ranked.length)-1].rank,'tie'));
   if(i&&ranked.length)menu.add(new Option('Move to first','first'));
   if(s.rank)menu.add(new Option('Remove rank','remove'));
   menu.add(new Option(s.tier==='alltime'?'Move to honorable mentions':'Move to all-time greats','transfer'));
   menu.onchange=()=>{
    if(menu.value==='first')move(s,'place',rows[0]);
    else if(menu.value==='tie')move(s,'tie',rows[Math.min(i,ranked.length)-1]);
    else if(menu.value)move(s,menu.value);
   };
   row.append(menu);
   row.onkeydown=e=>{
    if(e.target===menu||!['ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();if(s.rank)shift(e.key==='ArrowUp'?-1:1);else if(e.key==='ArrowUp')move(s,'place');
   };
   row.ondragstart=e=>{drag=s;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',s.title)};
   row.ondragover=e=>{
    if(!drag||drag===s||!s.rank)return;
    e.preventDefault();row.dataset.drop=rows.indexOf(drag)<i?'after':'before';
   };
   row.ondragleave=()=>delete row.dataset.drop;
   row.ondrop=e=>{e.preventDefault();if(drag&&s.rank)move(drag,'place',s);drag=null};
   row.ondragend=()=>{drag=null;for(const el of list.querySelectorAll('[data-drop]'))delete el.dataset.drop};
   fragment.append(row);
  });
  list.replaceChildren(fragment);
  if(!rows.length)list.textContent='No songs in this collection.';
  if(focusId){const row=list.querySelector('[data-id="'+focusId+'"]');row?.focus({preventScroll:true});row?.scrollIntoView({block:'nearest'})}
 }
 open.onclick=()=>{
  order=songLibrary.filter(s=>['alltime','honorable'].includes(s.tier)).map(s=>({id:s.id,title:s.title,artist:s.artist,albumId:s.albumId,tier:s.tier,beforeTier:s.tier,rank:s.rank??null,beforeRank:s.rank??null}));
  history=[];collection.value=document.getElementById('song-filter').value==='honorable'?'honorable':'alltime';
  draw();sheet.showModal();list.scrollTop=0;
 };
 collection.onchange=()=>{draw();list.scrollTop=0};
 undo.onclick=()=>{const state=history.pop();if(state){order=state.order;collection.value=state.tier;draw(state.id)}};
 cancel.onclick=()=>sheet.close();
 sheet.oncancel=e=>{if(busy)e.preventDefault()};
 sheet.onkeydown=e=>{
  if(e.metaKey&&e.key.toLowerCase()==='z'){e.preventDefault();undo.click()}
  if(e.metaKey&&e.key.toLowerCase()==='s'){e.preventDefault();save.click()}
 };
 save.onclick=async()=>{
  if(busy||!dirty())return;
  busy=true;list.inert=true;collection.disabled=save.disabled=cancel.disabled=undo.disabled=true;status.textContent='Saving…';
  try{
   songLibrary=await window.music.reorderSongs(order);
   sheet.close();renderSongs();renderHome();toast('Song order saved');
  }catch(e){
   status.textContent=window.musicFeedback?.message(e)||e.message;
   try{songLibrary=await window.music.songs();renderSongs()}catch{}
  }
  finally{busy=false;list.inert=false;collection.disabled=cancel.disabled=false;save.disabled=!dirty();undo.disabled=!history.length}
 };
})();
