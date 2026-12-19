const $=s=>document.querySelector(s);let songLibrary=[],songEditing=null,albumTracks=[],catalogAlbumId=null,catalogUrl='',coverOrigin=null,metadataTimer=null,metadataRequest=0,metadataBusy=false,lastAutoQuery='',sourcedMetadataKey='';let albumFavoriteOverrides={},legacyFavoriteText='',trackAnnotations=Object.create(null),trackNotes=Object.create(null),trackRatings=Object.create(null),notesFormat='plain';let albums=[],editing=null,coverData='';const labels=['Song quality / tracklist strength','Cohesion','Standouts','Replay value','Artistic impact'],weights=window.musicRatingModel.weights;const form=$('#form');labels.forEach((title,i)=>{
 const row=document.createElement('div');row.className='rating';
 const label=document.createElement('label');label.htmlFor='rating-number-'+i;label.textContent=i===0?'Song quality':title;
 const weight=document.createElement('span');weight.className='rating-weight';weight.textContent=Math.round(weights[i]*100)+'%';const labelGroup=document.createElement('div');labelGroup.className='rating-label';labelGroup.append(label,window.ratingInfoButton(i),weight);
 const slider=document.createElement('input');Object.assign(slider,{type:'range',min:'0',max:'10',step:'0.5',value:'0',id:'rating-slider-'+i});slider.setAttribute('aria-label',title+' slider');
 const number=document.createElement('input');Object.assign(number,{name:'r'+i,type:'number',min:'0',max:'10',step:'0.5',required:false,value:'',id:'rating-number-'+i,placeholder:'—'});number.setAttribute('aria-label',title+' precise rating');
 slider.addEventListener('input',()=>{number.value=slider.value;});number.addEventListener('input',()=>{slider.value=number.value||0;});row.append(labelGroup,slider,number);$('#ratings').append(row);
});
function statusOf(x){return window.musicRatingModel.status(x);}
function draftRatings(){return labels.map((_,i)=>form.elements['r'+i].value===''?null:Number(form.elements['r'+i].value));}
function updateStatus(){
 for(const range of document.querySelectorAll('#ratings input[type=range],#connection-slider'))range.style.setProperty('--pct',range.value*10+'%');
 const value=window.musicRatingModel.overall(draftRatings());labels.forEach((_,i)=>form.elements['r'+i].required=false);$('#preview').textContent=value===null?'Unrated':value.toFixed(2);$('#score-unit').hidden=value===null;renderRatingOverview();$('#rating-hint').textContent='Your score updates as you rate. Blank categories count as 0; all zeros means unrated.';}
function preview(){updateStatus();window.musicPolish?.changed();}
form.addEventListener('input',preview);
let toastTimer;function toast(s,action){clearTimeout(toastTimer);const target=$('#toast');target.replaceChildren(document.createTextNode(s));if(action){const b=document.createElement('button');b.textContent='Undo';b.onclick=async()=>{b.disabled=true;try{await action();target.style.display='none';}catch(e){toast(e.message);}};target.append(b);}target.style.display='block';toastTimer=setTimeout(()=>target.style.display='none',action?12000:3000);}
let albumRevisions=[],externalVersion,refreshGeneration=0;
async function refresh(){
 const generation=++refreshGeneration;
 const [delta,songs,queue]=await Promise.all([window.music.albumChanges(albumRevisions,externalVersion),window.music.songs(),window.music.listeningState()]);
 if(generation!==refreshGeneration)return;
 const changed=externalVersion===undefined||delta.changed.length||delta.index.length!==albumRevisions.length;
 if(changed){
  const records=new Map(albums.map(a=>[a.id,a]));
  for(const a of delta.changed)records.set(a.id,{...a,score:window.musicRatingModel.albumScore(a),genre:window.musicGenres.normalize(a.genre)});
  albums=delta.index.map(([id])=>records.get(id));
  indexedAlbums=null;albumsById.clear();overviewAlbums=null;
  for(const selector of ['.toolbar','.collection-heading'])$(selector).hidden=!albums.length;
  $('#compare-albums').hidden=albums.length<2;
  const genre=$('#genre'),current=genre.value;
  const genres=[...new Set(albums.map(a=>a.genre).filter(Boolean))].sort();
  genre.replaceChildren(new Option('All genres',''),...genres.map(g=>new Option(g,g)));
  $('#genres').replaceChildren(...[...new Set([...window.musicGenres.categories,...genres])].sort().map(g=>new Option(g,g)));
  genre.value=genres.includes(current)?current:'';
 }
 albumRevisions=delta.index;externalVersion=delta.version;songLibrary=songs;listeningState=queue;
 if(changed)render();
 renderHome();renderSongs();if(latestSync)paintSync(latestSync);
}
const albumNames=new Intl.Collator(undefined,{sensitivity:'base',numeric:true}),libraryCardCache=new WeakMap(),albumSearchCache=new WeakMap();
function searchableAlbum(x){const journal=(x.journal||[]).map(e=>e.text).join(' '),values=[x.album,x.artist,x.notes,x.memory,journal];let cached=albumSearchCache.get(x);if(!cached||values.some((v,i)=>v!==cached.values[i])){cached={values,text:values.join(' ').toLowerCase()};albumSearchCache.set(x,cached);}return cached.text;}
$('#filter-toggle').onclick=()=>{
 const panel=$('#more-filters');
 panel.hidden=!panel.hidden;
 $('#filter-toggle').setAttribute('aria-expanded',String(!panel.hidden));
};
function render(){
 if($('#albums-page').hidden)return;
 const q=$('#search').value.toLowerCase(),g=$('#genre').value,filter=$('#rating-filter').value,mode=$('#sort').value;
 const rows=albums.filter(x=>matchesRatingFilter(x,filter)&&(!g||x.genre===g)&&(!q||searchableAlbum(x).includes(q))).sort((a,b)=>compareAlbums(a,b,mode));
 const activeFilters=[g,filter!=='all'].filter(Boolean).length;
 $('#filter-toggle').textContent=activeFilters?'Filters ('+activeFilters+')':'Filters';
 const cards=[];
 const count=document.querySelector('#albums-page .collection-heading h2');
 count.textContent=rows.length===albums.length?albums.length+(albums.length===1?' record':' records'):rows.length+' of '+albums.length+' records';
 for(const x of rows){const values=[x.album,x.artist,x.year,x.genre,x.score,x.coverData];let cached=libraryCardCache.get(x);
  if(!cached||values.some((v,i)=>v!==cached.values[i])){const card=document.createElement('button');card.className='card';card.dataset.contextAlbum=x.id;card.setAttribute('aria-label','Edit '+x.album);const title=document.createElement('h3');title.textContent=x.album;title.title=x.album;const artist=document.createElement('p');artist.textContent=x.artist;artist.title=x.artist;const info=document.createElement('small');info.textContent=[x.year,x.genre].filter(Boolean).join(' · ');const sleeve=artwork(x,true),score=sleeve.querySelector('.badge');
 score.className='record-score';score.title=x.score==null?'Unrated':score.textContent+' / 10';
 card.setAttribute('aria-label',x.album+', '+x.artist+', '+score.title);
 const caption=document.createElement('div');caption.className='record-caption';caption.append(title,artist);
 card.append(sleeve,caption,info);card.title=[x.album,x.artist,info.textContent,x.score==null?'Unrated':Number(x.score).toFixed(2)+' / 10'].filter(Boolean).join(' · ');
 card.onclick=()=>open(x);cached={values,card};libraryCardCache.set(x,cached);}
  cards.push(cached.card);
 }
 const library=$('#library'),shelves=library.classList.contains('shelves');
 const current=shelves?library.querySelectorAll('.card'):library.children;
 if(cards.length&&(!shelves||library.firstElementChild?.classList.contains('shelf-row'))&&cards.length===current.length&&cards.every((card,i)=>current[i]===card))return;
 cabinetCovers.disconnect();
 for(const card of cards){
  const img=card.querySelector('img');
  if(img&&cabinetSources.has(img))cabinetCovers.observe(img);
 }
 if(shelves&&cards.length&&library.clientWidth)layoutShelves(cards);
 else library.replaceChildren(...cards);
 if(!rows.length)$('#library').textContent=filter==='unranked'?'No unranked albums match these filters.':q||g||filter==='ranked'?'No albums match these filters.':'No albums here yet. Log something worth listening to.';if(!albums.length)renderFirstRecord();
}
function open(x){metadataRequest++;metadataBusy=false;clearTimeout(metadataTimer);lastAutoQuery='';sourcedMetadataKey='';catalogUrl=x?.catalogUrl||'';coverOrigin=x?.coverOrigin||(x?.coverData?'manual':null);editing=x?.id??null;albumFavoriteOverrides={...(x?.albumFavoriteOverrides||{})};trackAnnotations=Object.assign(Object.create(null),JSON.parse(JSON.stringify(x?.trackAnnotations||{})));trackNotes=Object.assign(Object.create(null),x?.trackNotes||{});trackRatings=Object.assign(Object.create(null),x?.trackRatings||{});notesFormat=x?.notesFormat||'plain';window.albumExperience?.reset(!!x);legacyFavoriteText=x?.favorite||'';albumTracks=JSON.parse(JSON.stringify(x?.tracks||[]));catalogAlbumId=x?.catalogAlbumId??null;form.reset();coverData=x?.coverData??'';$('#cover-file').value='';for(const k of ['album','artist','year','genre','notes'])form.elements[k].value=x?.[k]??'';renderCover();form.elements.personalConnection.value=x?.personalConnection??'';$('#connection-slider').value=x?.personalConnection??0;form.elements.lastListenedOn.value=x?.lastListenedOn||'';form.elements.listeningFormat.value=['record','cd','streaming'].includes(x?.listeningFormat)?x.listeningFormat:'';form.elements.weedStatus.value=x?.weedStatus==='high'?'high':'';$('#album-details').hidden=true;$('#edit-album-details').setAttribute('aria-expanded','false');labels.forEach((_,i)=>{form.elements['r'+i].value=x?.ratings[i]??'';$('#rating-slider-'+i).value=x?.ratings[i]??0;});document.querySelectorAll('#editor details').forEach(d=>d.open=false);$('#editor').classList.toggle('adding-record',!x);$('#edit-ratings').textContent=x?'Edit ratings':'Add ratings & notes';$('#formtitle').textContent=x?'Album notes':'Add an album';$('#save').textContent=x?'Save changes':'Add to collection';$('#delete').hidden=!x;$('#error').textContent='';preview();selectAlbumTab(!x||x.score!=null?'tracks':'review');renderTracks();$('#catalog-results').replaceChildren();updateMetadataLine(x?(x.tracks?.length?trackCount(x.tracks.length)+' · Saved on this Mac':'Find the tracklist below to complete this album.'):'Enter an album and artist. Tracks and cover will look up automatically.');$('#find-tracks').disabled=false;$('#find-tracks').textContent='Find tracks & cover';renderAlbumQueue();$('#editor').showModal();$('#editor .sheet-scroll').scrollTop=0;window.musicPolish?.opened('album');if(!x)form.elements.album.focus();if(/^sticky fingers$/i.test(x?.album?.trim()||'')&&/rolling stones/i.test(x?.artist||''))runWildHorses();if(isWishYouWereHere(x?.album,x?.artist))runWishYouWereHere();if(isZiggyStardust(x?.album,x?.artist))runStarman();}
$('#add').onclick=()=>open();$('#close').onclick=()=>$('#editor').close();$('#delete').onclick=async()=>{const id=editing;try{if(await window.music.remove(id)){$('#editor').close();await refresh();toast('Album removed',async()=>{await window.music.restoreAlbum(id);await refresh();toast('Album restored');});}}catch(e){$('#error').textContent=e.message;}};
form.onsubmit=async e=>{e.preventDefault();const firstAlbum=!editing&&!albums.length&&!$('#home-page').hidden;const keepOpen=e.submitter?.dataset.saveInPlace==='true';if(metadataBusy){$('#error').textContent='Finishing the album lookup. Save again in a moment, or close and reopen to cancel it.';return;}clearTimeout(metadataTimer);const x={...(albums.find(a=>a.id===editing)||{}),id:editing,trackAnnotations,trackNotes,trackRatings,notesFormat,personalConnection:form.elements.personalConnection.value===''?null:Number(form.elements.personalConnection.value),albumFavoriteOverrides,coverData,coverOrigin,catalogUrl,tracks:albumTracks,catalogAlbumId,ratings:labels.map((_,i)=>form.elements['r'+i].value===''?null:Number(form.elements['r'+i].value)),lastListenedOn:form.elements.lastListenedOn.value,listeningFormat:form.elements.listeningFormat.value,weedStatus:form.elements.weedStatus.value};for(const k of ['album','artist','year','genre','notes'])x[k]=k==='genre'?window.musicGenres.normalize(form.elements[k].value):form.elements[k].value;const duplicate=window.musicAlbumIdentity.duplicate(albums,x);if(duplicate){showDuplicate(duplicate.id);return;}const saveButton=$('#save');if(saveButton.disabled)return;const submittedState=window.musicPolish?.capture('album');saveButton.disabled=true;const saveLabel=saveButton.textContent;saveButton.textContent='Saving…';try{const result=await window.music.save(x);if(result?.duplicateId){showDuplicate(result.duplicateId);return;}if(!keepOpen)$('#editor').close();await refresh();
 if(firstAlbum&&!keepOpen&&albums.length===1&&!listeningState.current){
  try{await changeListening(albums[0].id,'current');$('#home-service')?.focus({preventScroll:true})}
  catch{toast('Album saved. Choose it from your cabinet to listen.');return}
 }
 if(keepOpen){if(!editing){const saved=window.musicAlbumIdentity.duplicate(albums,{...x,id:null});if(!saved)throw Error('Saved, but the album could not be reopened.');editing=saved.id;$('#formtitle').textContent='Album notes';$('#delete').hidden=false;}if(editing===x.id&&JSON.stringify(draftRatings())===JSON.stringify(x.ratings)&&form.elements.personalConnection.value===String(x.personalConnection??''))form.dispatchEvent(new Event('ratings-saved'));if(submittedState)window.musicPolish?.saved('album',submittedState);renderRatingOverview();renderAlbumQueue();}toast(keepOpen?'Changes saved':'Saved to your collection');}catch(e){$('#error').textContent=e.message;}finally{saveButton.disabled=false;saveButton.textContent=keepOpen&&editing?'Save changes':saveLabel;window.musicPolish?.changed();}};
let duplicateId=null;
function showDuplicate(id){duplicateId=id;const existing=albums.find(a=>a.id===id);$('#duplicate-description').textContent=existing?existing.album+' by '+existing.artist+' is already here.':'This album is already in your library.';$('#duplicate-dialog').showModal();}
$('#duplicate-keep').onclick=()=>$('#duplicate-dialog').close();
$('#duplicate-open').onclick=async()=>{const id=duplicateId;try{const latest=await window.music.list();const existing=latest.find(a=>a.id===id);if(!existing)throw Error('This album is no longer available. Keep editing to save your draft.');$('#duplicate-dialog').close();$('#editor').close();open({...existing,score:window.musicRatingModel.albumScore(existing)});}catch(e){$('#duplicate-description').textContent=e.message;}};
$('#restore-library').onclick=async()=>{const button=$('#restore-library');button.disabled=true;try{const result=await window.music.restoreLibrary();if(result){window.turntableRoom?.clearDrafts();$('#search').value='';$('#genre').value='';$('#rating-filter').value='all';await refresh();renderBackupStatus();toast('Restored '+result.albums+' album'+(result.albums===1?'':'s')+' and '+result.songs+' song'+(result.songs===1?'':'s'));}}catch(e){toast('Restore failed: '+e.message);}finally{button.disabled=false;}};
for(const id of ['search','genre','rating-filter','sort'])$('#'+id).addEventListener('input',render);$('#backup').onclick=async()=>{try{if(await window.music.backup())toast('Backup saved');}catch(e){toast(window.musicFeedback.message(e,'backup'));}};$('#csv').onclick=async()=>{try{if(await window.music.csv())toast('Excel export saved');}catch(e){toast(window.musicFeedback.message(e,'export'));}};refresh().catch(e=>toast(e.message));

function trackCount(n){return n+' track'+(n===1?'':'s');}
function localDate(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
// Delay assigning large data URLs until the card approaches the viewport.
const cabinetSources=new WeakMap();
// Bound image decoding bursts during navigation and fast scrolling.
const pendingCovers=new Set();
let coverFrame=0;
function loadVisibleCovers(){
 coverFrame=0;
 const start=performance.now();
 let started=0;
 for(const target of pendingCovers){
  pendingCovers.delete(target);
  const source=cabinetSources.get(target);
  if(!source||!target.isConnected)continue;
  target.src=source;
  cabinetSources.delete(target);
  cabinetCovers.unobserve(target);
  if(++started>=4||performance.now()-start>4)break;
 }
 if(pendingCovers.size)coverFrame=requestAnimationFrame(loadVisibleCovers);
}
const cabinetCovers=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries){
  if(isIntersecting)pendingCovers.add(target);
  else pendingCovers.delete(target);
 }
 if(!coverFrame&&pendingCovers.size)coverFrame=requestAnimationFrame(loadVisibleCovers);
},{rootMargin:'240px'});
function artwork(x,badge=false){
 const art=document.createElement('div');art.className='art';let hash=0;for(const c of x.artist||'Music')hash=(hash*31+c.charCodeAt(0))|0;art.style.setProperty('--tone',`oklch(44% .055 ${Math.abs(hash)%360})`);
 const vinyl=document.createElement('div');vinyl.className='vinyl';const initial=document.createElement('span');initial.textContent=(x.artist||'♪').slice(0,1);vinyl.append(initial);art.append(vinyl);
 if(x.coverData&&/^data:image\/(jpeg|png|webp);base64,/.test(x.coverData)){const img=document.createElement('img');img.decoding='async';if(badge){cabinetSources.set(img,x.coverData)}else img.src=x.coverData;img.alt=x.album+' album cover';img.addEventListener('error',()=>img.remove());art.append(img);}
 if(badge){const b=document.createElement('span');b.className='badge';b.textContent=x.score==null?'Unrated':x.score.toFixed(2);art.append(b);}return art;
}
function renderCover(){$('#cover-preview').replaceChildren(artwork({artist:form.elements.artist.value,album:form.elements.album.value,coverData}));$('#remove-cover').hidden=!coverData;window.musicPolish?.changed();}
$('#cover-file').onchange=async()=>{const file=$('#cover-file').files[0];if(!file)return;if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>20*1024*1024){toast('Choose a PNG, JPEG, or WebP under 20 MB.');return;}
 try{const bitmap=await createImageBitmap(file);const canvas=document.createElement('canvas');const scale=Math.min(1,800/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();coverData=canvas.toDataURL('image/jpeg',.88);coverOrigin='manual';renderCover();}catch(e){toast('Could not open that image. Try another cover.');}};
$('#remove-cover').onclick=()=>{coverData='';coverOrigin='manual';$('#cover-file').value='';renderCover();};
function renderHome(){window.musicHome?.render();}
function setView(view){$('#library').classList.toggle('shelves',view==='shelves');$('#grid-view').setAttribute('aria-pressed',String(view!=='shelves'));$('#shelf-view').setAttribute('aria-pressed',String(view==='shelves'));localStorage.setItem('collectionView',view);render();}
$('#grid-view').onclick=()=>setView('grid');$('#shelf-view').onclick=()=>setView('shelves');setView(localStorage.getItem('collectionView')||'grid');

function cabinetColumns(width){return Math.max(2,Math.min(6,Math.floor((width+20)/206)))}
function layoutShelves(input){if(!$('#library').classList.contains('shelves')||!$('#library').clientWidth)return;const cards=Array.isArray(input)?input:[...$('#library').querySelectorAll('.card')];if(!cards.length)return;const columns=cabinetColumns($('#library').clientWidth);const fragment=document.createDocumentFragment();for(let i=0;i<cards.length;i+=columns){const row=document.createElement('div');row.className='shelf-row';row.style.setProperty('--columns',columns);row.append(...cards.slice(i,i+columns));fragment.append(row);}$('#library').replaceChildren(fragment);}
// Hidden pages have no measurable width. Regroup shelves when the cabinet is
// revealed, or when a sidebar/window change crosses a column boundary.
let shelfLayoutFrame=0;
const shelfObserver=new ResizeObserver(()=>{const library=$('#library');if(!library.classList.contains('shelves')||!library.clientWidth)return;const columns=cabinetColumns(library.clientWidth);if(library.querySelector('.shelf-row')?.style.getPropertyValue('--columns')===String(columns))return;cancelAnimationFrame(shelfLayoutFrame);shelfLayoutFrame=requestAnimationFrame(layoutShelves);});
shelfObserver.observe($('#library'));


form.elements.album.addEventListener('input',renderCover);form.elements.artist.addEventListener('input',renderCover);

// Song collections and album tracks share the same saved song identities.
const songForm=$('#song-form');
const {normalizeSong,songKey}=window.albumFavorites;
function tierLabel(t){return {alltime:'All-time great',honorable:'Honorable mention',favorite:'Favorite'}[t]||'';}
function tierIcon(t){return {alltime:'★',honorable:'✦',favorite:'♥'}[t]||'';}
let indexedAlbums=null,albumsById=new Map();
function linkedAlbum(song){if(indexedAlbums!==albums){indexedAlbums=albums;albumsById=new Map(albums.map(a=>[a.id,a]));}return albumsById.get(song.albumId)||null;}
function songForTrack(track){if(!editing)return null;return songLibrary.find(s=>s.albumId===editing&&['alltime','honorable'].includes(s.tier)&&songKey(s.title)===songKey(track.title));}
function legacyFavorite(track){const val=normalizeSong(legacyFavoriteText);const title=songKey(track.title);return title.length>2&&val.includes(title);}
function isAlbumFavorite(track){const key=songKey(track.title);return Object.hasOwn(albumFavoriteOverrides,key)?albumFavoriteOverrides[key]:legacyFavorite(track)||songLibrary.some(s=>s.albumId===editing&&s.tier==='favorite'&&songKey(s.title)===key);}
async function toggleAlbumFavorite(track,button){const key=songKey(track.title),value=!isAlbumFavorite(track),id=editing;button.disabled=true;try{if(id){const overrides=await window.music.setAlbumFavorite(id,key,value);const album=albums.find(a=>a.id===id);if(album)album.albumFavoriteOverrides=overrides;renderHome();if(editing!==id||!$('#editor').open)return;albumFavoriteOverrides=overrides;}else albumFavoriteOverrides={...albumFavoriteOverrides,[key]:value};renderTracks();}catch(e){toast(e.message);button.disabled=false;}}
function selectAlbumTab(tab){$('#tracks-panel').hidden=false;$('#review-panel').hidden=tab!=='review';$('#rating-overview').hidden=tab==='review';$('#connection-overview').hidden=tab==='review';$('#album-review').hidden=tab==='review'||!form.elements.notes.value.trim();renderRatingOverview();}
$('#edit-ratings').onclick=()=>{selectAlbumTab('review');$('#review-panel').scrollIntoView({block:'nearest',behavior:'smooth'});};$('#ratings-done').onclick=()=>{selectAlbumTab('tracks');$('#rating-overview').scrollIntoView({block:'nearest',behavior:'smooth'});};
function renderTracks(){const target=$('#tracklist');target.replaceChildren();const linked=editing?songLibrary.filter(s=>s.albumId===editing):[];const rows=albumTracks.length?albumTracks:linked.map(s=>({title:s.title,artist:s.artist}));$('#track-source').textContent=albumTracks.length?trackCount(albumTracks.length)+' · '+(catalogAlbumId?'Saved catalog tracklist':'Your tracklist'):rows.length?'Songs linked to this album. Find or enter its full tracklist below.':'Find the right album edition online, or enter tracks manually. No account needed.';$('#manual-tracks').value=albumTracks.map(t=>t.title).join('\n');
 for(const [i,track] of rows.entries()){const song=songForTrack(track);const favorite=isAlbumFavorite(track);const row=document.createElement('div');row.className='track-row';row.dataset.contextTrack=i;const number=document.createElement('span');number.className='track-number';number.textContent=String(i+1);const title=document.createElement('button');title.type='button';title.className='track-title track-title-play';title.textContent=track.title;title.playTarget={type:'track',title:track.title,artist:track.artist||form.elements.artist.value,album:form.elements.album.value,albumId:editing,catalogId:track.catalogId};window.musicServices.bind(title,title.playTarget,'title');title.onclick=()=>window.musicSpotify?.play({...title.playTarget,albumId:editing,album:form.elements.album.value,artist:track.artist||form.elements.artist.value});const mark=document.createElement('button');mark.type='button';mark.className='track-mark '+(favorite?'marked':'');mark.textContent=favorite?'♥':'♡';mark.title=favorite?'Remove album favorite':'Favorite on this album';mark.setAttribute('aria-label',(favorite?'Remove album favorite: ':'Favorite on this album: ')+track.title);mark.setAttribute('aria-pressed',String(favorite));mark.onclick=()=>toggleAlbumFavorite(track,mark);const name=document.createElement('div');name.className='track-name';name.append(title);if(song){const badge=document.createElement('span');badge.className='song-tier-badge';badge.textContent=tierIcon(song.tier);badge.title=tierLabel(song.tier);badge.setAttribute('aria-label',tierLabel(song.tier));name.append(badge);} const duration=document.createElement('span');duration.className='track-duration';if(track.duration){const seconds=Math.round(track.duration/1000);duration.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');}const note=window.albumTrackNote(track,i);row.append(number,name,mark,note.button,duration);target.append(row,note.panel);}window.musicPolish?.changed();
}
$('#apply-tracks').onclick=()=>{metadataRequest++;metadataBusy=false;clearTimeout(metadataTimer);$('#find-tracks').disabled=false;$('#find-tracks').textContent='Find tracks & cover';const titles=$('#manual-tracks').value.split(/\r?\n/).map(t=>t.trim()).filter(Boolean);albumTracks=titles.map((title,i)=>({...albumTracks.find(t=>t.title===title),title,number:i+1}));catalogAlbumId=null;renderTracks();toast('Tracklist ready. Save the album to keep it.');};
function catalogDeadline(promise,ms=15000){let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('The catalog took too long. Your notes are safe; retry Find tracks & cover or save now.')),ms);})]).finally(()=>clearTimeout(timer));}
function updateMetadataLine(message){$('#metadata-status').textContent=message;}
function metadataKey(){return JSON.stringify([form.elements.album.value,form.elements.artist.value].map(editionMatch.key));}
async function useCatalogAlbum(candidate,request,automatic=false){
 const key=metadataKey();const data=await catalogDeadline(window.music.albumDetails(candidate.id),16000);
 if(request!==metadataRequest||!$('#editor').open||metadataKey()!==key)return false;
 if(automatic&&(!editionMatch.confirms(candidate,data)||!editionMatch.bestMatch([candidate],form.elements.album.value,form.elements.artist.value,form.elements.year.value))){
  updateMetadataLine('Check the year and track count before choosing an edition.');return false;
 }
 if(!data.tracks.length)throw Error('No song tracklist is available for that edition. Try another edition or enter it manually.');
 form.elements.album.value=data.album||candidate.album;form.elements.artist.value=data.artist||candidate.artist;albumTracks=data.tracks;sourcedMetadataKey=metadataKey();catalogAlbumId=data.id;catalogUrl=data.catalogUrl;
 if(data.coverData&&(!coverData||coverOrigin!=='manual')){coverData=data.coverData;coverOrigin='catalog';}
 if(data.year&&!form.elements.year.value)form.elements.year.value=data.year;
 if(!form.elements.genre.value)form.elements.genre.value=window.musicGenres.normalize(data.genre);
 renderTracks();renderCover();$('#catalog-results').replaceChildren();updateMetadataLine(data.coverError||('Found '+trackCount(data.tracks.length)+(data.coverData?' and cover artwork':'')+'. Save the album to keep them.'));return true;
}
function renderCatalogChoices(results,request,parent=null){const container=$('#catalog-results');container.replaceChildren();container.onkeydown=e=>{if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key)||!e.target.closest('.catalog-result'))return;const items=[...container.querySelectorAll('.catalog-result:not(:disabled)')],index=items.indexOf(e.target.closest('.catalog-result'));if(!items.length)return;e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?items.length-1:Math.max(0,Math.min(items.length-1,index+(e.key==='ArrowDown'?1:-1)));items[next].focus({preventScroll:true});items[next].scrollIntoView({block:'nearest'});};if(!results.length){container.textContent='No editions found. Try a different title or enter tracks and artwork manually.';return;}const heading=document.createElement('p');heading.className='field-hint';heading.textContent=parent?'Choose a release by year, format and track count.':'Choose the edition you listened to.';container.append(heading);
 container.scrollTop=0;
 if(parent){
  const back=document.createElement('button');back.type='button';back.textContent='← All results';
  back.onclick=()=>{if(!metadataBusy)renderCatalogChoices(parent,request)};container.append(back);
 }
 for(const r of results){const b=document.createElement('button');b.type='button';b.className='catalog-result';const label=r.album+' by '+r.artist;const title=document.createElement('strong'),artist=document.createElement('span'),details=document.createElement('small');title.textContent=r.album;artist.className='catalog-result-artist';artist.textContent=r.artist;details.textContent=[r.year,r.count?trackCount(r.count):'',r.edition,r.source].filter(Boolean).join(' · ');b.append(title,artist,details);b.setAttribute('aria-label',[label,details.textContent].filter(Boolean).join(' · '));b.title=details.textContent;b.onclick=async()=>{if(metadataBusy)return;metadataBusy=true;b.disabled=true;const group=String(r.id).startsWith('mb:');b.textContent=group?'Finding editions…':'Loading tracks and cover…';try{
 if(group){
  const choices=await catalogDeadline(window.music.searchAlbums({group:r.id}),15000)
  if(request!==metadataRequest||!$('#editor').open)return
  if(!choices.length){b.replaceChildren(title,artist,details);b.disabled=false;updateMetadataLine('No official editions found. Choose another result.');return}
  renderCatalogChoices(choices,request,results)
  container.querySelector('.catalog-result')?.focus({preventScroll:true})
 }else await useCatalogAlbum(r,request);}catch(e){if(request===metadataRequest)metadataBusy=false;updateMetadataLine(window.musicFeedback.message(e,'catalog'));b.replaceChildren(title,artist,details);b.disabled=false;}finally{if(request===metadataRequest)metadataBusy=false;}};container.append(b);}}
async function findAlbumMetadata(automatic=false){
 const title=form.elements.album.value.trim(),artist=form.elements.artist.value.trim();if(title.length<2||artist.length<2)return;
 const request=++metadataRequest,key=metadataKey();metadataBusy=true;const button=$('#find-tracks');button.disabled=true;button.textContent='Looking up…';updateMetadataLine('Finding tracks and cover artwork…');
 try{const results=await catalogDeadline(window.music.searchAlbums({album:title,artist}),15000);if(request!==metadataRequest||!$('#editor').open||metadataKey()!==key)return;
 const year=form.elements.year.value;
 const match=editionMatch.bestMatch(results,title,artist,year);
 if(year)results.sort((a,b)=>Number(b.year===year&&editionMatch.key(b.album)===editionMatch.key(title)&&editionMatch.key(b.artist)===editionMatch.key(artist))-Number(a.year===year&&editionMatch.key(a.album)===editionMatch.key(title)&&editionMatch.key(a.artist)===editionMatch.key(artist)));
 if(automatic&&!editing&&!albumTracks.length&&match){renderCatalogChoices(results,request);updateMetadataLine('Album found. Loading its tracklist…');await useCatalogAlbum(match,request,true);}
 else{renderCatalogChoices(results,request);updateMetadataLine(results.length?'Select an album to use its title, artist, tracks, and cover.':'No matching album found. You can still save and add tracks or a cover yourself.');}}
 catch(e){if(request===metadataRequest){lastAutoQuery='';metadataBusy=false;button.disabled=false;button.textContent='Find tracks & cover';updateMetadataLine(e.message?.includes('too long')?e.message:'The catalog is unavailable right now. You can save your album and retry Find tracks & cover later.');}}
 finally{if(request===metadataRequest){metadataBusy=false;button.disabled=false;button.textContent='Find tracks & cover';}}
}
function scheduleAlbumMetadata(){clearTimeout(metadataTimer);const key=metadataKey();if(key===sourcedMetadataKey)return;if(form.elements.album.value.trim().length<2||form.elements.artist.value.trim().length<2||key===lastAutoQuery)return;metadataTimer=setTimeout(()=>{lastAutoQuery=key;findAlbumMetadata(true);},1400);}
for(const name of ['album','artist'])form.elements[name].addEventListener('input',()=>{metadataRequest++;metadataBusy=false;$('#catalog-results').replaceChildren();$('#find-tracks').disabled=false;$('#find-tracks').textContent='Find tracks & cover';if(!editing&&catalogAlbumId&&sourcedMetadataKey&&metadataKey()!==sourcedMetadataKey){albumTracks=[];catalogAlbumId=null;catalogUrl='';if(coverOrigin==='catalog'){coverData='';coverOrigin=null;}renderCover();renderTracks();updateMetadataLine('Album changed. Looking for the new match…');}scheduleAlbumMetadata();});
$('#find-tracks').onclick=()=>{clearTimeout(metadataTimer);findAlbumMetadata(false);};


$('#editor').addEventListener('close',()=>{metadataRequest++;metadataBusy=false;clearTimeout(metadataTimer);});
function showPage(page){if(page==='turntable')page='home';document.body.dataset.page=page;if(page!=='people'&&document.querySelector('#people-page'))document.querySelector('#people-page').hidden=true;document.querySelector('#nav-people')?.classList.toggle('selected',page==='people');if(page!=='people')document.querySelector('#nav-people')?.removeAttribute('aria-current');if(page!=='profile'&&document.querySelector('#profile-page'))document.querySelector('#profile-page').hidden=true;document.querySelector('#sidebar-profile')?.removeAttribute('aria-current');for(const name of ['home','albums','songs','history','settings']){const selected=page===name;$('#'+name+'-page').hidden=!selected;$('#nav-'+name).classList.toggle('selected',selected);if(selected)$('#nav-'+name).setAttribute('aria-current','page');else $('#nav-'+name).removeAttribute('aria-current');}if(page==='home')renderHome();if(page==='albums')render();if(page==='songs')renderSongs();if(page==='turntable')renderListeningDesk();window.scrollTo({top:0});}
$('#nav-home').onclick=()=>showPage('home');$('#nav-settings').onclick=()=>showPage('settings');$('#nav-albums').onclick=()=>showPage('albums');$('#nav-songs').onclick=()=>showPage('songs');$('#turntable-shortcut').onclick=()=>showPage('turntable');$('#add-song').onclick=()=>openSong();
function renderSongs(){if($('#songs-page').hidden)return;const q=$('#song-search').value.toLowerCase(),filter=$('#song-filter').value;const target=$('#songs-list');const groups=document.createDocumentFragment();for(const tier of ['alltime','honorable']){if(filter!=='all'&&filter!==tier)continue;const songs=songLibrary.filter(s=>s.tier===tier&&(!q||[s.title,s.artist,linkedAlbum(s)?.album||s.albumTitle].join(' ').toLowerCase().includes(q))).sort((a,b)=>(a.rank??99999)-(b.rank??99999)||a.title.localeCompare(b.title));if(!songs.length)continue;const section=document.createElement('section');section.className='song-group';const heading=document.createElement('h2');heading.textContent=({alltime:'All-time greats',honorable:'Honorable mentions',favorite:'Favorites'}[tier]);const count=document.createElement('span');count.textContent=String(songs.length);count.className='song-count';heading.append(count);
 section.append(heading);for(const s of songs){const row=document.createElement('div');row.className='song-row';row.dataset.contextSong=s.id;const button=document.createElement('button');button.className='song-main';const title=document.createElement('strong');title.textContent=s.title;const info=document.createElement('small');const record=linkedAlbum(s);
 info.textContent=s.artist;
 const copy=document.createElement('span');copy.append(title,info);
 if(record)button.append(artwork(record));
 else{const stub=document.createElement('span');stub.className='song-placeholder';stub.textContent='♪';stub.setAttribute('aria-hidden','true');button.append(stub)}
 button.append(copy);button.onclick=()=>openSong(s);const play=document.createElement('button');
 play.type='button';play.className='song-play';
 const playSong={type:'track',title:s.title,artist:s.artist,album:record?.album||s.albumTitle||'',albumId:record?.id||null};
 window.musicServices.bind(play,playSong,'icon');
 play.onclick=()=>window.musicSpotify.play(playSong);
 button.setAttribute('aria-label','Edit '+s.title+' by '+s.artist);
 const rank=document.createElement('span');rank.className='song-rank';
 rank.textContent=s.rank?String(s.rank).padStart(2,'0'):'—';
 rank.title=s.rank?'Rank '+s.rank:'Unranked';
 row.append(rank,button);const lyrics=document.createElement('button');lyrics.type='button';lyrics.className='song-lyrics';lyrics.textContent='Lyrics';lyrics.setAttribute('aria-label','Lyrics and notes for '+s.title);lyrics.onclick=()=>window.musicLyrics?.open({...s,album:linkedAlbum(s)?.album||s.albumTitle});const link=document.createElement('button');link.className='song-album-link';
 link.textContent=record?record.album:s.albumTitle||'Link album';
 link.title=record?'Open '+record.album:'Link an album in Edit song';
 link.onclick=()=>record?open(record):openSong(s);
 row.append(link,lyrics,play);section.append(row);}groups.append(section);}target.replaceChildren(groups);if(!target.children.length)target.textContent=q||filter!=='all'?'No songs match. Try a different title or collection.':'Add a song to start your list.';}
function openSong(song){songEditing=song?.id??null;songForm.reset();$('#song-album').replaceChildren(new Option('Not in my album collection yet',''));for(const a of [...albums].sort((a,b)=>a.album.localeCompare(b.album)))$('#song-album').add(new Option(a.album+' — '+a.artist,String(a.id)));for(const k of ['title','artist','albumTitle','rank'])songForm.elements[k].value=song?.[k]??'';songForm.elements.albumId.value=song?.albumId??'';songForm.elements.tier.value=song?.tier||'alltime';$('#unlinked-album-label').hidden=!!songForm.elements.albumId.value;$('#song-delete').hidden=!songEditing;$('#song-form-title').textContent=songEditing?'Edit song':'Add a song';$('#song-error').textContent='';$('#song-editor').showModal();window.musicPolish?.opened('song');if(isWildHorses(song?.title,song?.artist))runWildHorses();if(isWishYouWereHere(song?.title,song?.artist))runWishYouWereHere();if(isStarman(song?.title,song?.artist))runStarman();}
$('#song-album').onchange=()=>{$('#unlinked-album-label').hidden=!!songForm.elements.albumId.value;const a=albums.find(a=>a.id===Number(songForm.elements.albumId.value));if(a&&!songForm.elements.artist.value)songForm.elements.artist.value=a.artist;};
$('#song-close').onclick=()=>$('#song-editor').close();$('#song-delete').onclick=async()=>{if(await window.music.removeSong(songEditing)){$('#song-editor').close();songLibrary=await window.music.songs();renderSongs();if($('#editor').open)renderTracks();}};
songForm.onsubmit=async e=>{e.preventDefault();const keepOpen=e.submitter?.dataset.saveInPlace==='true',submittedState=window.musicPolish?.capture('song');const button=songForm.querySelector('[type=submit]');button.disabled=true;try{const x={...(songLibrary.find(s=>s.id===songEditing)||{}),id:songEditing};for(const k of ['title','artist','albumTitle','tier','rank'])x[k]=songForm.elements[k].value;x.albumId=Number(songForm.elements.albumId.value)||null;await window.music.saveSong(x);songLibrary=await window.music.songs();if(!keepOpen)$('#song-editor').close();else{if(!songEditing){songEditing=songLibrary.find(s=>songKey(s.title)===songKey(x.title)&&normalizeSong(s.artist)===normalizeSong(x.artist))?.id;$('#song-form-title').textContent='Song notes';$('#song-delete').hidden=false;}if(editing===x.id&&JSON.stringify(draftRatings())===JSON.stringify(x.ratings)&&form.elements.personalConnection.value===String(x.personalConnection??''))form.dispatchEvent(new Event('ratings-saved'));if(submittedState)window.musicPolish?.saved('song',submittedState);}renderSongs();if($('#editor').open)renderTracks();toast('Saved to your Songs collection');}catch(e){$('#song-error').textContent=e.message;}finally{button.disabled=false;}};
for(const id of ['song-search','song-filter'])$('#'+id).addEventListener('input',renderSongs);




form.addEventListener('invalid',e=>{if(e.target.closest('#review-panel'))selectAlbumTab('review');const section=e.target.closest('details');if(section)section.open=true;},true);

// Sync lives in a utility sheet, keeping the collection quiet between runs.
let syncPoll=null,syncRefreshing=false,lastSyncCount=-1,latestSync=null,syncWasRunning=false;
function paintSync(state){
 const issues=[...state.review,...state.failed].filter(issue=>{const a=albums.find(x=>x.id===issue.id);return !issue.id||!!a&&(!a.coverData||!a.tracks?.length);});
 const hasHistory=!!state.total||!!state.processed||!!state.updated;
 $('#sync-panel').hidden=!(hasHistory||state.running);
 $('#sync-progress').max=Math.max(1,state.total);$('#sync-progress').value=state.processed;$('#sync-progress').hidden=!state.running;
 $('#sync-text').textContent=state.running?'Syncing '+state.processed+' of '+state.total+(state.current?' · '+state.current:''):(state.cancelled?'Stopped · ':'Last sync · ')+state.updated+' albums updated'+(issues.length?' · '+issues.length+' need a look':' · All set');
 $('#sync-run').disabled=state.running;$('#sync-run').textContent=state.running?'Syncing…':'Sync missing details';$('#sync-stop').hidden=!state.running;
 $('#sync-history').hidden=!hasHistory||state.running;$('#sync-history').textContent='Last sync'+(issues.length?' · '+issues.length+' to review':' · All set');
 $('#sync-library').textContent=state.running?'Updating details…':'Update artwork & tracklists';$('#sync-sidebar-status').textContent=state.running?state.processed+' of '+state.total+' albums':'';
 $('#sync-attention').hidden=!issues.length;$('#sync-attention-title').textContent=issues.length+' album'+(issues.length===1?'':'s')+' needing attention';
 const target=$('#sync-issues');target.replaceChildren();for(const issue of issues){const b=document.createElement('button');b.className='sync-issue';const album=albums.find(a=>a.id===issue.id);b.textContent=(album?.album||issue.album)+' · '+issue.reason;b.onclick=()=>{if(album){$('#sync-dialog').close();open(album);}};target.append(b);}
}
async function showSync(state){latestSync=state;if(lastSyncCount===-1){lastSyncCount=state.processed;}else if(state.processed!==lastSyncCount&&!syncRefreshing){lastSyncCount=state.processed;syncRefreshing=true;try{await refresh();}finally{syncRefreshing=false;}}paintSync(state);if(syncWasRunning&&!state.running)toast(state.cancelled?'Library sync stopped':'Library sync complete');syncWasRunning=state.running;if(!state.running&&syncPoll){clearInterval(syncPoll);syncPoll=null;}}
function pollSync(){if(!syncPoll)syncPoll=setInterval(()=>window.music.syncStatus().then(showSync).catch(()=>{}),1500);}
async function openSync(){if(!$('#sync-dialog').open)$('#sync-dialog').showModal();try{await refresh();await showSync(await window.music.syncStatus());}catch(e){toast(e.message);}}
$('#sync-library').onclick=openSync;$('#sync-history').onclick=openSync;$('#sync-close').onclick=()=>$('#sync-dialog').close();
$('#sync-run').onclick=async()=>{try{await showSync(await window.music.startSync());if(latestSync.running)pollSync();}catch(e){toast(e.message);}};
$('#sync-stop').onclick=()=>window.music.cancelSync().then(()=>{$('#sync-text').textContent='Stopping after the current album…';});
window.music.syncStatus().then(async state=>{await showSync(state);if(state.running)pollSync();}).catch(()=>{});

let overviewSignature='',overviewAlbums=null,reviewPreviewText=null,reviewPreviewFormat=null;
function renderRatingOverview(){
 const signature=JSON.stringify([editing,form.elements.album.value,form.elements.artist.value,form.elements.personalConnection.value,...labels.map((_,i)=>form.elements['r'+i].value)]);
 if(signature!==overviewSignature||overviewAlbums!==albums){overviewSignature=signature;overviewAlbums=albums;
 const connection=form.elements.personalConnection.value;$('#connection-overview-value').textContent=connection===''?'Not rated':Number(connection).toFixed(1)+' / 10';
 const ratings=draftRatings(),overall=window.musicRatingModel.overall(ratings),scored=overall!==null;
 $('#overview-score').textContent=scored?overall.toFixed(2):'Unrated';$('#overview-unit').hidden=!scored;
 const draft={id:editing,album:form.elements.album.value,artist:form.elements.artist.value,ratings,score:overall};const rank=scored?window.musicRatingModel.position(draft,albums):null;
 $('#overview-rank').textContent=scored?'#'+rank+' in your collection':'Not ranked yet';
 const group=$('#overview-categories');
 labels.forEach((name,i)=>{
  let item=group.children[i];
  if(!item){
   item=document.createElement('div');
   const title=document.createElement('span');title.textContent=i===0?'Song quality':name;title.className='category-name';title.append(window.ratingInfoButton(i));
   const bar=document.createElement('div');bar.className='category-meter';bar.setAttribute('aria-hidden','true');bar.append(document.createElement('i'));
   item.append(document.createElement('strong'),title,bar);group.append(item);
  }
  const raw=form.elements['r'+i].value;
  if(item.dataset.rating===raw)return;
  item.dataset.rating=raw;
  item.firstElementChild.textContent=raw!==''?Number(raw).toFixed(1):'—';
  item.lastElementChild.firstElementChild.style.width=Math.max(0,Math.min(100,Number(raw)*10))+'%';
 });
 }
 const review=form.elements.notes.value.trim();$('#album-review').hidden=!review||!$('#review-panel').hidden;if(!$('#album-review').hidden&&(review!==reviewPreviewText||notesFormat!==reviewPreviewFormat)){window.musicReviewFormat.render($('#overview-review'),review,notesFormat);reviewPreviewText=review;reviewPreviewFormat=notesFormat;}
}

function compareAlbums(a,b,mode){
 const byAlbum=()=>albumNames.compare(a.album,b.album);
 if(mode==='score'||mode==='score-asc')return window.musicRatingModel.compare(a,b,mode==='score-asc');
 if(mode==='recent')return b.id-a.id;
 if(mode==='artist')return albumNames.compare(a.artist,b.artist)||byAlbum();
 if(mode==='year'||mode==='year-asc'){
  const ay=Number(a.year)||null,by=Number(b.year)||null;
  if(ay==null||by==null)return ay==null&&by==null?byAlbum():ay==null?1:-1;
  return (mode==='year'?by-ay:ay-by)||byAlbum();
 }
 return byAlbum();
}

function matchesRatingFilter(album,filter){return filter==='unranked'?album.score==null:filter==='ranked'?album.score!=null:true;}

let listeningState={current:null,next:[]};
async function changeListening(id,action){listeningState=await window.music.changeListening(id,action);renderHome();}
function renderAlbumQueue(busy=false){
 const current=!!editing&&listeningState.current===editing,index=listeningState.next.indexOf(editing),queued=index>=0;
 $('#album-queue-state').textContent=!editing?'Save this album to add it to your queue.':current?'On the turntable':queued?'Up Next · '+(index+1)+' in queue':'Choose your next listen';
 $('#queue-listen-now').disabled=busy||!editing||current;$('#queue-listen-now').textContent=current?'✓ On turntable':'Set on turntable';
 $('#queue-listen-now').title='Keep this record on Home without starting playback';
 $('#queue-add-next').hidden=current;$('#queue-add-next').disabled=busy||!editing||queued;$('#queue-add-next').textContent=queued?'✓ In Up Next':'＋ Add to Up Next';
 $('#queue-remove').hidden=!current&&!queued;$('#queue-remove').disabled=busy;$('#queue-remove').textContent=current?'Clear Turntable':'Remove';
 $('#queue-save-status').textContent='';
}
async function setAlbumQueue(action){const id=editing;if(!id)return;renderAlbumQueue(true);try{await changeListening(id,action);if(editing===id){renderAlbumQueue();$('#queue-save-status').textContent=action==='current'?'Now on the turntable':action==='next'?'Added to Up Next':'Removed from queue';}}catch(e){if(editing===id){renderAlbumQueue();$('#queue-save-status').textContent=e.message;}}}
$('#queue-listen-now').onclick=()=>setAlbumQueue('current');
$('#queue-add-next').onclick=()=>setAlbumQueue('next');
$('#queue-remove').onclick=()=>setAlbumQueue('clear');
function renderListeningDesk(){renderHome();}

async function renderBackupStatus(){if(!window.music.automaticBackupStatus)return;try{const state=await window.music.automaticBackupStatus();const label=$('#automatic-backup-status');label.textContent=state.error?'Backup needs attention':state.lastBackup?'Last copy · '+new Date(state.lastBackup).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'First copy pending';label.classList.toggle('backup-warning',!!state.error);$('#automatic-backups').title=state.error?state.error:'Keeps the latest '+state.retained+' complete local copies. Click to open the folder.';}catch{}}
$('#automatic-backups').onclick=()=>window.music.openAutomaticBackups().catch(e=>toast(e.message));let backupStatusTimer;
function watchBackupStatus(){
 clearInterval(backupStatusTimer);
 if(document.hidden||$('#settings-page').hidden)return;
 renderBackupStatus();
 backupStatusTimer=setInterval(renderBackupStatus,30000);
}
document.addEventListener('visibilitychange',watchBackupStatus);
new MutationObserver(watchBackupStatus).observe($('#settings-page'),{attributes:true,attributeFilter:['hidden']});
watchBackupStatus();

function albumFavoriteTitles(album){return window.albumFavorites.titles(album,songLibrary);}

$('#edit-review').onclick=()=>{selectAlbumTab('review');form.elements.notes.focus();form.elements.notes.scrollIntoView({block:'center',behavior:'smooth'});};

function renderFirstRecord(){
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
 const root=$('#library');root.replaceChildren();
 const section=make('section','first-record');section.setAttribute('aria-labelledby','welcome-title');
 const art=make('div','welcome-record');art.setAttribute('aria-hidden','true');art.append(make('span','welcome-record-label'));
 const copy=make('div','welcome-copy'),eyebrow=make('span','eyebrow','WELCOME TO SONICALLY'),title=make('h2','','Make room for your music');title.id='welcome-title';
 copy.append(eyebrow,title,make('p','welcome-description','Rate the records you love, capture what you hear, and discover what shapes your taste. Five categories give each rating structure. Your perspective makes it yours.'));
 const actions=make('div','welcome-actions'),add=make('button','primary','＋ Add your first album');add.type='button';add.onclick=()=>open();
 const appearance=make('button','welcome-appearance','Choose your look');appearance.type='button';appearance.onclick=()=>{showPage('settings');window.showPreference('Appearance')};actions.append(add,appearance);copy.append(actions,make('p','welcome-reassurance','No account needed. Your collection stays on this Mac.'));
 const hero=make('div','welcome-hero');hero.append(art,copy);section.append(hero);
 const steps=make('ol','welcome-steps');for(const [heading,body] of [['Find a record','Enter an album and artist to find its artwork and tracks.'],['Make it yours','Rate five categories, write a review, or leave it unranked for later.'],['Keep listening','Queue your next album and collect the songs that stay with you.']]){const li=make('li');li.append(make('h3','',heading),make('p','',body));steps.append(li);}section.append(steps);
 const history=make('div','welcome-history'),historyCopy=make('div');historyCopy.append(make('h3','','Already have your Spotify history?'),make('p','','Import your download to explore your listening stats. Albums and ratings are added separately.'));
 const historyButton=make('button','','Explore listening history ↗');historyButton.type='button';historyButton.onclick=()=>$('#nav-history').click();history.append(historyCopy,historyButton);section.append(history);root.append(section);
}

for(const event of ['change','blur'])form.elements.genre.addEventListener(event,()=>{form.elements.genre.value=window.musicGenres.normalize(form.elements.genre.value);preview();});
