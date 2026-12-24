// Preserve the original controls, service integrations and edition-specific sections.
(()=>{
 const grid=document.querySelector('#settings-page .settings-content');
 const personal=grid.querySelector('#settings-personal');
 grid.prepend(personal);
 const sections={Appearance:personal,Playback:grid.querySelector('#settings-listening'),Profile:grid.querySelector('#profile-settings'),Library:grid.querySelector('#settings-library'),About:grid.querySelector('#settings-app')};
 sections.Playback.after(sections.Profile);
 const nav=document.createElement('div');
 nav.id='preferences-tabs';
 nav.setAttribute('role','tablist');
 nav.setAttribute('aria-label','Settings');
 grid.before(nav);
 const names=Object.keys(sections);
 function select(name){
  if(!names.includes(name))return;
  for(const [i,label] of names.entries()){
   const active=label===name;
   sections[label].hidden=!active;
   nav.children[i].setAttribute('aria-selected',String(active));
   nav.children[i].tabIndex=active?0:-1;
  }
 }
 for(const [i,label] of names.entries()){
  const tab=document.createElement('button'),panel=sections[label];
  tab.type='button';tab.id='pref-'+label.toLowerCase();tab.textContent=label;
  tab.setAttribute('role','tab');tab.setAttribute('aria-controls',panel.id);
  panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',tab.id);
  tab.onclick=()=>select(label);
  tab.onkeydown=e=>{
   const next={ArrowLeft:(i+names.length-1)%names.length,ArrowRight:(i+1)%names.length,Home:0,End:names.length-1}[e.key];
   if(next===undefined)return;
   e.preventDefault();select(names[next]);nav.children[next].focus();
  };
  nav.append(tab);
 }
 const version=document.createElement('small');
 version.textContent='Sonically '+window.musicReleaseNotes.version;
 sections.About.querySelector('h3').append(version);
 const profileLink=document.createElement('button');
 profileLink.type='button';profileLink.className='profile-link';profileLink.textContent='View profile ↗';
 profileLink.onclick=()=>document.querySelector('#sidebar-profile').click();
 sections.Profile.querySelector('.profile-photo-actions').append(profileLink);
 window.showPreference=select;
 select('Appearance');
})();
document.addEventListener('DOMContentLoaded',()=>{
 const root=document.documentElement;
 const sound=document.createElement('label');
 sound.className='appearance-surprises';
 sound.innerHTML='Play a click when minimizing the player <input type="checkbox" role="switch" id="magnet-click">';
 document.querySelector('.settings-music').append(sound);
 const toggle=sound.querySelector('input');
 toggle.checked=localStorage.getItem('sonically.magnet')!=='off';
 toggle.onchange=()=>localStorage.setItem('sonically.magnet',toggle.checked?'on':'off');
 const shortcut=document.createElement('label');
 shortcut.className='appearance-surprises';
 shortcut.innerHTML='Use Space to play or pause outside text fields <input type="checkbox" role="switch" id="space-playback">';
 sound.after(shortcut);
 const space=shortcut.querySelector('input');
 space.checked=localStorage.getItem('sonically.spacePlayback')!=='off';
 function reflectShortcut(){
  const button=document.querySelector('#spotify-toggle');
  if(space.checked)button.setAttribute('aria-keyshortcuts','Space');
  else button.removeAttribute('aria-keyshortcuts');
 }
 reflectShortcut();
 space.onchange=()=>{
  reflectShortcut();
  localStorage.setItem('sonically.spacePlayback',space.checked?'on':'off');
 };
 const key=()=>'sonically.palette.'+root.dataset.theme;
 const validHex=x=>/^#[a-f0-9]{6}$/i.test(x);
 function luminance(hex){
  return [.2126,.7152,.0722].reduce((sum,k,i)=>{
   const v=parseInt(hex.slice(1+2*i,3+2*i),16)/255;
   return sum+k*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  },.05);
 }
 function ratio(a,b){const r=luminance(a)/luminance(b);return Math.max(r,1/r)}
 const safe=([bg,text,a])=>ratio(bg,text)>=4.5&&ratio(bg,a)>=4.5;
 const applied=new Set();
 function clear(){for(const p of applied)root.style.removeProperty(p);applied.clear()}
 function loadPalette(){
  clear();
  let colors;
  try{colors=JSON.parse(localStorage.getItem(key()))}catch{return}
  if(!Array.isArray(colors)||colors.length!==3||!colors.every(validHex)||!safe(colors))return;
  const [bg,text,accent]=colors;
  const mix=n=>'color-mix(in oklch,'+text+' '+n+'%, '+bg+')';
  const values={bg,text,accent,panel:bg,sidebar:bg,raised:mix(6),input:mix(6),muted:mix(85),dim:mix(80),rule:text+'30',primary:accent,'accent-ink':ratio(accent,'#ffffff')>=4.5?'#ffffff':'#000000',bar:accent,'bar-end':accent,selected:accent+'15',glow:accent+'09'};
  for(const [k,v] of Object.entries(values)){const p='--theme-'+k;root.style.setProperty(p,v.startsWith('#')?sonicColor.css(v):v);applied.add(p)}
 }
 loadPalette();
 document.addEventListener('musicbook-theme-change',loadPalette);
});
