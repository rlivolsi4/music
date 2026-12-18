// Curated profile references only. Never changes library ratings or listening history.
(()=>{
 const key='sonically.profile.v1';let state={},records=[],songs=[],loadId=0;
 try{state=JSON.parse(localStorage.getItem(key)||'{}')||{};}catch{}
 if(!state||typeof state!=='object'||Array.isArray(state))state={};
 const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
 const page=node('main',null,'profile-page');page.id='profile-page';page.hidden=true;document.querySelector('#home-page').before(page);
 const dialog=node('dialog',null,'profile-editor');dialog.setAttribute('aria-label','Edit your profile');document.body.append(dialog);
 const identity=()=>{try{return JSON.parse(localStorage.getItem('musicbook.profile')||'{}')||{};}catch{return {};}};
 const album=id=>records.find(a=>String(a.id)===String(id));
 const track=id=>songs.find(s=>s.profileKey===id);
 const refs=kind=>(Array.isArray(state[kind])?state[kind]:[]).filter(x=>typeof x==='string').slice(0,5);
 function save(next){try{localStorage.setItem(key,JSON.stringify(next));state=next;return true;}catch{return false;}}
 function image(data,alt){const img=node('img');if(/^data:image\/(jpeg|png|webp);base64,/.test(data||''))img.src=data;img.alt=alt;return img;}
 function recordCard(a,large=false){const b=node('button',null,'profile-record'+(large?' featured-record':''));b.type='button';const title=node('h3',a.album);title.title=a.album;b.append(artwork(a),title,node('p',a.artist));b.onclick=()=>open(a);return b;}
 function render(){
  page.replaceChildren();page.dataset.layout=state.layout==='gallery'?'gallery':'journal';page.style.setProperty('--profile-accent',/^#[0-9a-f]{6}$/i.test(state.accent)?state.accent:'#ad4527');
  const banner=node('div',null,'profile-banner');if(state.cover)banner.append(image(state.cover,''));
  const head=node('header',null,'profile-heading'),who=node('div'),id=identity();
  const avatar=node('div',null,'profile-portrait');if(id.photo)avatar.append(image(id.photo,'Your profile photo'));else avatar.textContent=(id.name||'S').slice(0,1).toUpperCase();
  who.append(node('h1',id.name||'Your profile'),node('p',String(state.bio||records.length+' albums · '+songs.filter(t=>['alltime','honorable'].includes(t.tier)).length+' saved songs')));
  const edit=node('button','Edit profile ↗');edit.type='button';edit.onclick=editProfile;const actions=node('div',null,'profile-heading-actions'),publicProfile=node('button','Public profile ↗');publicProfile.type='button';publicProfile.onclick=()=>window.sonicallyPeople?.showMine();actions.append(edit);if(typeof window.sonicallyPeople?.showMine==='function')actions.append(publicProfile);head.append(avatar,who,actions);page.append(head);if(state.cover)page.append(banner);
  const section=node('section',null,'profile-shelf');section.append(node('h2',state.albumHeading||'Favorite records'));
  const grid=node('div',null,'profile-records');const chosen=[...new Set([state.featured,...refs('albums')].filter(Boolean).map(String))].map(album).filter(Boolean).slice(0,3);
  for(let i=0;i<3;i++){if(chosen[i]){
   const slot=node('div',null,'favorite-slot'),change=node('button','Change','change-favorite');
   change.type='button';change.setAttribute('aria-label','Change '+chosen[i].album);change.onclick=()=>editProfile(i);
   slot.append(recordCard(chosen[i]),change);grid.append(slot);
  }else{const add=node('button','＋ Choose an album','profile-add-record');add.type='button';add.onclick=()=>editProfile(i);grid.append(add);}}section.append(grid);page.append(section);
  const song=refs('songs').map(track).find(Boolean);const songSection=node('section',null,'profile-one-song');songSection.append(node('span',state.songHeading||'On repeat','profile-kicker'));
  if(song){const record=album(song.albumId);if(record)songSection.append(artwork(record));songSection.append(node('h2',song.title),node('p',song.artist));if(state.songNote)songSection.append(node('p',state.songNote,'profile-song-note'));}else{const choose=node('button','Choose a song ↗');choose.onclick=editProfile;songSection.append(choose);}const body=node('div',null,'profile-body');body.append(section,songSection);page.append(body);
  const top=records.filter(a=>a.score!=null).sort((a,b)=>b.score-a.score).slice(0,6);
  if(top.length){
   const row=node('section',null,'profile-top');row.append(node('h2','Top rated'));
   for(const a of top){const card=recordCard(a);card.append(node('small',Number(a.score).toFixed(2)));row.append(card)}
   page.append(row);
  }
 }
 async function show(){showPage('profile');page.hidden=false;document.querySelector('#sidebar-profile').setAttribute('aria-current','page');render();const request=++loadId;try{const [a,s]=await Promise.all([window.music.list(),window.music.songs()]);if(request!==loadId)return;records=a;songs=s.map(x=>({...x,profileKey:'song:'+x.id}));for(const rec of a)for(const [i,t] of (rec.tracks||[]).entries())if(!songs.some(x=>x.albumId===rec.id&&songKey(x.title)===songKey(t.title)))songs.push({...t,albumId:rec.id,artist:t.artist||rec.artist,profileKey:`album:${rec.id}:${songKey(t.title)}`});render();}catch{page.append(node('p','Couldn’t load your library. Open your profile again to retry.'));}}
 document.querySelector('#sidebar-profile').onclick=show;
 document.addEventListener('sonically-profile-changed',()=>{if(!page.hidden)render();});
 function editProfile(slot){
  dialog.replaceChildren();const form=node('form');form.append(node('h2','Edit profile'),node('p','Three albums and one song. Pick what feels like you.'));
  function field(label,type,value,max){const wrap=node('label',label),input=node('input');input.type=type;input.value=value||'';input.maxLength=max;wrap.append(input);form.append(wrap);return input;}
  const name=field('Name','text',identity().name,60),bio=field('One line about you (optional)','text',state.bio,160);
  function picker(label,items,value){
   const wrap=node('div',null,'profile-search-picker'),caption=node('label',label),input=node('input'),results=node('div',null,'profile-search-results'),selection={value:items.some(x=>x.value===value)?value:''};
   input.type='search';input.autocomplete='off';input.placeholder='Search your library…';input.setAttribute('aria-label',label);results.hidden=true;results.setAttribute('aria-label',label+' results');
   const selectedLabel=()=>items.find(x=>x.value===selection.value)?.label||'';input.value=selectedLabel();
   function choose(item){selection.value=item?.value||'';input.value=selectedLabel();results.hidden=true;selection.onchange?.();}
   function search(){results.replaceChildren();const q=input.value.toLocaleLowerCase().trim();const matches=items.filter(x=>!q||x.label.toLocaleLowerCase().includes(q));
    const clear=node('button','Clear selection','profile-search-clear');clear.type='button';clear.onclick=()=>choose(null);results.append(clear);
    for(const item of matches.slice(0,40)){const button=node('button',item.label);button.type='button';button.onclick=()=>choose(item);results.append(button);}
    if(!matches.length)results.append(node('p','No matches in your library.'));else if(matches.length>40)results.append(node('p','Keep typing to narrow the results.'));results.hidden=false;
   }
   input.onfocus=()=>{input.select();search();};input.oninput=()=>{selection.value='';selection.onchange?.();search();};input.onkeydown=e=>{if(e.key==='Enter'&&!results.hidden){e.preventDefault();results.querySelectorAll('button')[1]?.click();}if(e.key==='Escape'){e.preventDefault();e.stopPropagation();results.hidden=true;}if(e.key==='ArrowDown'){e.preventDefault();results.querySelectorAll('button')[1]?.focus();}};
   wrap.addEventListener('focusout',()=>setTimeout(()=>{if(!wrap.contains(document.activeElement))results.hidden=true;},0));caption.append(input);wrap.append(caption,results);return {wrap,select:selection};
  }
  const albumGroup=node('div',null,'profile-album-choices');const initial=[...new Set([state.featured,...refs('albums')].filter(Boolean).map(String))].filter(id=>album(id)).slice(0,3);
  const options=records.map(a=>({value:String(a.id),label:a.album+' · '+a.artist})).sort((a,b)=>a.label.localeCompare(b.label));
  const picks=Array.from({length:3},(_,i)=>{const {wrap,select}=picker('Album '+(i+1),options,initial[i]);const preview=node('div',null,'profile-choice-art');const paint=()=>{preview.replaceChildren();const a=album(select.value);if(a)preview.append(artwork(a));else preview.textContent='＋';};select.onchange=paint;paint();wrap.prepend(preview);albumGroup.append(wrap);return select;});form.append(albumGroup);
  const {wrap,select:song}=picker('Your featured song',songs.map(s=>({value:s.profileKey,label:s.title+' · '+s.artist})).sort((a,b)=>a.label.localeCompare(b.label)),refs('songs')[0]);form.append(wrap);
  const customization=node('details',null,'profile-customization');customization.append(node('summary','A personal touch'));form.append(customization);
  const accent=field('Accent color','color',state.accent||'#ad4527',7),albumHeading=field('Album section title','text',state.albumHeading||'Favorite records',70),songHeading=field('Song section title','text',state.songHeading||'On repeat',50);const songNote=field('Why this song? (optional)','text',state.songNote,180);for(const input of [accent,albumHeading,songHeading,songNote])customization.append(input.parentElement);
  if(!records.length)form.append(node('p','Add a few albums to your cabinet first, then feature them here.'));
  const status=node('p','', 'profile-save-status');status.setAttribute('role','status');const actions=node('div',null,'profile-actions'),cancel=node('button','Cancel'),submit=node('button','Save profile');cancel.type='button';cancel.onclick=()=>dialog.close();submit.type='submit';actions.append(cancel,submit);form.append(status,actions);
  const validators=Number.isInteger(slot)?[]:[name,bio,albumHeading,songHeading].map(window.profileLanguage.guard);
  form.onsubmit=e=>{e.preventDefault();status.textContent='';if(!validators.every(validate=>validate()))return;try{
   const choices=picks.map(s=>s.value).filter(Boolean);if(new Set(choices).size!==choices.length)throw Error('Choose a different album for each spot.');
   const draft={...state,bio:bio.value.trim(),accent:accent.value,songNote:songNote.value.trim(),albumHeading:albumHeading.value.trim(),songHeading:songHeading.value.trim(),featured:'',albums:choices,songs:song.value?[song.value]:[]};
   const oldIdentity=localStorage.getItem('musicbook.profile');const nextIdentity={...identity(),name:name.value.trim()};localStorage.setItem('musicbook.profile',JSON.stringify(nextIdentity));if(!save(draft)){if(oldIdentity===null)localStorage.removeItem('musicbook.profile');else localStorage.setItem('musicbook.profile',oldIdentity);throw Error('Couldn’t save your profile. Please try again.');}
   document.dispatchEvent(new Event('sonically-profile-saved'));dialog.close();render();
  }catch(error){status.textContent=error.message;}};
  if(Number.isInteger(slot)&&records.length){
   form.classList.add('single-choice');
   for(const item of [...form.children])if(![form.firstChild,albumGroup,status,actions].includes(item))item.remove();
   form.firstChild.textContent='Choose an album';
   submit.textContent='Save album';
   [...albumGroup.children].forEach((child,i)=>{if(i!==slot)child.remove()});
  }
  dialog.append(form);dialog.showModal();
  if(Number.isInteger(slot))albumGroup.querySelector('input')?.select();
 }
})();
