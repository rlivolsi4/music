// Listening-room colors stay local and never change the user's chosen skin.
(()=>{
 const room=document.querySelector('#listening-view'),cover=document.querySelector('#listening-cover'),toggle=document.querySelector('#album-atmosphere-toggle');
 const cache=new Map(),properties=['--theme-bg','--theme-panel','--theme-raised','--theme-input','--theme-text','--theme-muted','--theme-dim','--theme-accent','--theme-accent-ink','--theme-rule','--theme-selected','--theme-primary','--listen-soft','--listen-edge'];
 let enabled=true,source='',ticket=0;try{enabled=localStorage.getItem('musicbook.room-atmosphere')!=='off';}catch{}toggle.checked=enabled;
 function reset(){delete room.dataset.atmospherePalette;room.classList.remove('album-room-atmosphere');properties.forEach(p=>room.style.removeProperty(p));}
 function palette(data){
  const {colors,light,count}=sonicColor.sample(data);
  if(!count)return null;
  return {hue:colors[0]?.H??70,chroma:Math.min(.032,(colors[0]?.C??.024)*.24),dark:light<.62};
 }
 function apply(p){if(!p){reset();return;}if(p.colors){const c=p.colors,values=[c.bg,c.panel,c.raised,c.input,c.text,c.muted,c.dim,c.accent,c.ink,c.rule,c.selected,c.primary,c.soft,c.edge];properties.forEach((key,i)=>room.style.setProperty(key,sonicColor.css(values[i])));room.dataset.atmospherePalette=p.name;room.classList.add('album-room-atmosphere');return;}delete room.dataset.atmospherePalette;const {hue,chroma,dark}=p;
  const tone=(low,high,c=chroma)=>'oklch('+(dark?low:high)+'% '+c+' '+hue+')';
  const accent=tone(84,40,.105),edge=dark?'#ffffff24':'#00000024';
  const values=[tone(21,95),tone(26,98),tone(31,91),tone(30,92),
   tone(96,23,.008),tone(80,44,.012),tone(73,50,.012),accent,tone(18,99,.004),
   edge,tone(35,88),accent,tone(29,92),edge];
  properties.forEach((key,i)=>room.style.setProperty(key,values[i]));room.classList.add('album-room-atmosphere');}
 function refresh(force=false){const next=cover.querySelector('img')?.getAttribute('src')||'',identity=JSON.stringify([room.dataset.atmosphereAlbum,room.dataset.atmosphereArtist,next]);if(!force&&identity===source)return;source=identity;const id=++ticket;if(!enabled||!room.open){reset();return;}const curated=window.sonicallyAlbumPalettes?.find(room.dataset.atmosphereAlbum,room.dataset.atmosphereArtist);if(curated){apply(curated);return;}if(!next){reset();return;}if(cache.has(next)){apply(cache.get(next));return;}reset();const img=new Image();if(/^https?:/.test(next))img.crossOrigin='anonymous';img.onload=()=>{if(id!==ticket||!enabled||!room.open)return;try{const canvas=document.createElement('canvas');canvas.width=32;canvas.height=32;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,32,32);const p=palette(ctx.getImageData(0,0,32,32).data);if(cache.size>=12)cache.delete(cache.keys().next().value);cache.set(next,p);apply(p);}catch{reset();}};img.onerror=()=>{if(id===ticket)reset();};img.src=next;}

 toggle.onchange=()=>{enabled=toggle.checked;try{localStorage.setItem('musicbook.room-atmosphere',enabled?'on':'off');document.querySelector('#appearance-status').textContent='Saved on this Mac';}catch{}refresh(true);};
 new MutationObserver(()=>refresh()).observe(room,{attributes:true,attributeFilter:['data-atmosphere-album','data-atmosphere-artist']});
 new MutationObserver(()=>refresh()).observe(cover,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
 document.addEventListener('musicbook-listening-open',()=>refresh(true));
 room.addEventListener('close',()=>{ticket++;source='';reset();});
})();


// Sample distinct sleeve colors once per artwork, outside the scrollport.
(()=>{
 const room=document.querySelector('#listening-view'),cover=room.querySelector('#listening-cover'),toggle=document.querySelector('#album-atmosphere-toggle');
 const aura=document.createElement('div');aura.className='sleeve-aura';room.prepend(aura);
 const swatches=new Map();
 function sleeveLights(img,album,artist){
  const pet=/^pet sounds\b/i.test(album||'')&&/beach boys/i.test(artist||'');
  const key=img.src;
  if(!pet&&swatches.has(key))return swatches.get(key);
  if(!img.naturalWidth)return;
  try{
   const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
   const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,32,32);
   const {colors,count,light}=sonicColor.sample(ctx.getImageData(0,0,32,32).data);
   if(!count)return;
   const a=colors[0]||{H:70,C:0};
   const b=colors.find(c=>Math.abs(c.H-a.H)>40&&Math.abs(c.H-a.H)<320&&c.weight>a.weight*.08)||a;
   const swatch=c=>sonicColor.toHex('oklch('+Math.min(.85,Math.max(.38,light))+' '+Math.min(.19,c.C)+' '+c.H+')');
   const first=swatch(a),second=swatch(b);
   const v={Acolor:pet?'#59974e':first,Ax:23,Ay:26,Aspread:46,Astretch:55,Apower:50,
    Bcolor:pet?'#bb793b':second,Bx:34,By:63,Bspread:46,Bstretch:52,Bpower:32,
    Ccolor:pet?'#606e44':sonicColor.toHex('color-mix(in oklch,'+first+','+second+')'),Cx:70,Cy:40,Cspread:62,Cstretch:88,Cpower:12};
   // A smaller contrasting patch can carry the far side of the wider Home header.
   const accent=colors.find(c=>Math.abs(c.H-a.H)>75&&Math.abs(c.H-a.H)<285&&c.weight>a.weight*.015);
   if(!pet&&a===b&&accent)v.homeAccent=swatch(accent);
   if(!pet){
    if(swatches.size>=12)swatches.delete(swatches.keys().next().value);
    swatches.set(key,v);
   }
   return v;
  }catch{return null}
 }
 function sample(){
   const img=cover.querySelector('img');
   aura.hidden=true;window.currentRoomLights=null;
   if(!room.open||!img?.naturalWidth)return;
   const v=sleeveLights(img,room.dataset.atmosphereAlbum,room.dataset.atmosphereArtist);
   if(!v)return;
   window.currentRoomLights=v;
   aura.style.background=window.roomLights(v);aura.hidden=!toggle.checked;
 }
 const home=document.querySelector('#home-page');
 function paintHome(){
  const album=albums.find(a=>a.id===listeningState.current);
  const img=home.querySelector('.home-sleeve img');
  const preset=album&&toggle.checked&&window.homeStudioPalette?.(album);
  const curated=album&&toggle.checked&&window.sonicallyAlbumPalettes.find(album.album,album.artist)?.colors;
  const lights=album&&toggle.checked&&img?.src&&sleeveLights(img,album.album,album.artist);
  // Keep the previous colors until the new sleeve is ready, avoiding a flash of the skin.
  if(!preset&&!curated&&!lights&&toggle.checked&&album&&img&&!img.complete)return;
  const primary=preset?.primary||curated?.accent||lights?.Acolor;
  const secondary=preset?.secondary||curated?.panel||lights?.homeAccent||lights?.Bcolor;
  home.toggleAttribute('data-album-wash',!!primary);
  for(const [key,color] of [['--home-a',primary],['--home-b',secondary]]){
   if(color)home.style.setProperty(key,color);
   else home.style.removeProperty(key);
  }
 }
 window.refreshHomeAtmosphere=paintHome;
 for(const event of ['load','error']){
  home.addEventListener(event,e=>{if(e.target.matches('.home-sleeve img'))paintHome()},true);
 }
 toggle.addEventListener('change',paintHome);
 paintHome();
 toggle.addEventListener('change',sample);cover.addEventListener('load',sample,true);
 new MutationObserver(sample).observe(cover,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
 new MutationObserver(sample).observe(room,{attributes:true,attributeFilter:['data-atmosphere-album','data-atmosphere-artist']});
 document.addEventListener('musicbook-listening-open',sample);
})();
