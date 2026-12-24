// Layout preferences stay on this Mac; library data is untouched.
(()=>{
 const aside=document.querySelector('aside');aside.id='musicbook-sidebar';
 const toggle=document.createElement('button');
 toggle.type='button';toggle.id='sidebar-toggle';
 toggle.setAttribute('aria-controls','musicbook-sidebar');
 toggle.setAttribute('aria-label','Toggle sidebar');
 toggle.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="M9 4V20"/></svg>';
 aside.querySelector('.brand').replaceWith(toggle);
 const names={home:['Home','⌂'],albums:['Record cabinet','◉'],songs:['Songs','♫'],history:['History','◷'],settings:['Settings','⚙']};
 Object.entries(names).forEach(([id,[label,icon]],i)=>{const b=document.querySelector('#nav-'+id);b.replaceChildren();b.setAttribute('aria-label',label);b.title=label;const dot=document.createElement('span');dot.className='nav-symbol';dot.textContent=icon;dot.setAttribute('aria-hidden','true');const text=document.createElement('span');text.className='nav-label';text.textContent=label;const index=document.createElement('span');index.className='nav-index';index.textContent=String(i+1).padStart(2,'0');index.setAttribute('aria-hidden','true');b.append(dot,text,index);});

 const paths={home:'M3 9.5 10 3l7 6.5M5 8v9h10V8M8 17v-5h4v5',albums:'M4 3h12v14H4zM7 3v14M10 7h3M10 10h3',songs:'M8 14V5l8-2v9M8 8l8-2M8 14a2.5 2.5 0 1 1-2.5-2.5H8M16 12a2.5 2.5 0 1 1-2.5-2.5H16',history:'M3 10a7 7 0 1 0 2-5M3 3v5h5M10 6v5l3 2',settings:'M8 3h4l.7 2 1.8 1 2.1-.4 2 3.4-1.4 1.6v2l1.4 1.6-2 3.4-2.1-.4-1.8 1-.7 2H8l-.7-2-1.8-1-2.1.4-2-3.4L2.8 12v-2L1.4 8.4l2-3.4 2.1.4 1.8-1L8 3zM13 11a3 3 0 1 1-6 0 3 3 0 0 1 6 0'};
 for(const [id,path]of Object.entries(paths)){const icon=document.querySelector('#nav-'+id+' .nav-symbol');icon.innerHTML='<svg viewBox="0 0 20 22" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';}
 let profile={name:'',photo:''};try{const saved=JSON.parse(localStorage.getItem('musicbook.profile')||'{}');if(typeof saved.name==='string')profile.name=saved.name.slice(0,60);if(typeof saved.photo==='string'&&/^data:image\/jpeg;base64,/.test(saved.photo)&&saved.photo.length<150000)profile.photo=saved.photo;}catch{}
 const avatar=document.createElement('button');avatar.type='button';avatar.id='sidebar-profile';avatar.title='Your profile';avatar.setAttribute('aria-label','Your profile');const circle=document.createElement('span');circle.className='profile-avatar';const profileName=document.createElement('span');profileName.className='profile-name';avatar.append(circle,profileName);document.querySelector('#nav-settings').before(avatar);
 const card=document.createElement('section');card.className='settings-card';card.id='profile-settings';card.innerHTML='<span class="settings-kicker">PERSONAL TOUCH</span><h3>Profile</h3><p>Your name and photo stay on this Mac.</p><div class="settings-photo" aria-hidden="true"></div><label for="profile-name">Display name<input id="profile-name" maxlength="60" autocomplete="given-name"></label><div class="profile-photo-actions"><button type="button" id="profile-photo-choose">Choose photo…</button><button type="button" id="profile-photo-remove">Remove photo</button></div><input id="profile-photo-file" type="file" accept="image/png,image/jpeg,image/webp" hidden><span id="profile-status" role="status"></span>';document.querySelector('#settings-personal-grid').append(card);
 const name=document.querySelector('#profile-name'),file=document.querySelector('#profile-photo-file'),status=document.querySelector('#profile-status');name.value=profile.name;
 function paintProfile(){circle.replaceChildren();if(profile.photo){const image=document.createElement('img');image.src=profile.photo;image.alt='Your profile photo';circle.append(image);}else circle.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></svg>';const portrait=card.querySelector('.settings-photo');if(portrait)portrait.replaceChildren(circle.firstElementChild.cloneNode(true));profileName.textContent=profile.name||'Your profile';document.querySelector('#profile-photo-remove').hidden=!profile.photo;}
 function saveProfile(){try{localStorage.setItem('musicbook.profile',JSON.stringify(profile));status.textContent='';}catch{status.textContent='Couldn’t save this profile on your Mac.';}paintProfile();document.dispatchEvent(new Event('sonically-profile-changed'));}
 const validProfileName=window.profileLanguage.guard(name);
 name.onchange=()=>{if(!validProfileName())return;profile.name=name.value.trim();saveProfile();};avatar.onclick=()=>{showPage('settings');window.showPreference?.('Profile');card.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});name.focus({preventScroll:true});};document.querySelector('#profile-photo-choose').onclick=()=>file.click();document.querySelector('#profile-photo-remove').onclick=()=>{profile.photo='';file.value='';saveProfile();};
 file.onchange=async()=>{const chosen=file.files[0];if(!chosen)return;if(!['image/jpeg','image/png','image/webp'].includes(chosen.type)||chosen.size>5*1024*1024){status.textContent='Choose a PNG, JPEG, or WebP under 5 MB.';file.value='';return;}try{const source=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Image read failed'));reader.readAsDataURL(chosen);});const image=new Image();image.src=source;await image.decode();const canvas=document.createElement('canvas');canvas.width=canvas.height=224;const ctx=canvas.getContext('2d'),side=Math.min(image.width,image.height);ctx.fillStyle='#f5f2ec';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,(image.width-side)/2,(image.height-side)/2,side,side,0,0,canvas.width,canvas.height);profile.photo=canvas.toDataURL('image/jpeg',.85);saveProfile();}catch{status.textContent='Couldn’t open that image. Try another photo.';}finally{file.value='';}};paintProfile();
 document.addEventListener('sonically-profile-saved',()=>{try{const saved=JSON.parse(localStorage.getItem('musicbook.profile')||'{}');profile.name=saved.name||'';profile.photo=saved.photo||'';name.value=profile.name;paintProfile();}catch{}});
 // Reveal names on hover and keyboard focus.
 const tip=document.createElement('div');
 tip.className='rail-hint';tip.setAttribute('aria-hidden','true');tip.hidden=true;document.body.append(tip);
 const firstHoverDelay=240,skipDelay=450;
 let timer,owner,skipUntil=0;
 function hideHint(button,allowSkip=false){
  if(button&&button!==owner)return;
  clearTimeout(timer);
  if(!allowSkip)skipUntil=0;
  else if(!tip.hidden)skipUntil=performance.now()+skipDelay;
  tip.hidden=true;owner=null;
 }
 function showHint(button,immediate){
  if(button!==toggle&&document.documentElement.dataset.sidebar==='expanded')return;
  clearTimeout(timer);owner=button;
  function reveal(){
   const r=button.getBoundingClientRect();
   tip.textContent=button.getAttribute('aria-label');
   tip.style.top=r.top+r.height/2+'px';tip.hidden=false;
  }
  if(immediate||!tip.hidden||performance.now()<skipUntil)reveal();
  else timer=setTimeout(reveal,firstHoverDelay);
 }
 for(const button of aside.querySelectorAll('button[aria-label]')){
  button.removeAttribute('title');
  button.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')showHint(button,false)});
  button.addEventListener('focus',()=>{if(button.matches(':focus-visible'))showHint(button,true)});
  button.addEventListener('pointerleave',()=>hideHint(button,true));
  button.addEventListener('blur',()=>hideHint(button));
 }
 document.addEventListener('pointerdown',()=>hideHint(),true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')hideHint()});
 window.addEventListener('blur',()=>hideHint());
})();
