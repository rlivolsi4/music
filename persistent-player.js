// One interactive dock, anchored to the window rather than the sidebar.
(()=>{
 const player=document.querySelector('#spotify-player');if(!player)return;
 // Capture before focused buttons scroll the page or activate a different action.
 window.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.isComposing||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
  if(event.key==='Escape'){
   const menu=event.target.closest?.('.spotify-more[open],.player-more[open]');
   if(menu){event.preventDefault();menu.open=false;menu.querySelector('summary').focus()}
   return;
  }
  if(event.code!=='Space'&&event.key!==' ')return;
  const target=event.target;
  if(target.isContentEditable||target.closest?.('textarea,select,[role="textbox"],input:not([type="range"]):not([type="button"]):not([type="submit"])'))return;
  const toggle=document.getElementById('spotify-toggle');
  if(!toggle||toggle.disabled||player.hidden||document.getElementById('space-playback')?.checked===false)return;
  event.preventDefault();
  event.stopPropagation();
  if(!event.repeat)toggle.click();
 },true);
 const home=document.createComment('Player dock home');player.before(home);player.classList.add('anchored-glass');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),transparent=matchMedia('(prefers-reduced-transparency: reduce)');
 let stack=[],animation=null,partAnimations=[],last=null,scheduled=0,measuredHeight=0;
 const parts=['#spotify-listening-open','#spotify-mini-cover'];
 const visible=()=>!player.hidden&&player.getClientRects().length>0;
 // Only the current track's thumbnail supplies color. Lightness stays fixed for transport contrast.
 const mini=player.querySelector('#spotify-mini-cover');
 // Keep transport contrast independent of the page behind it.
 function palette(){
  const changed=player.dataset.surface!=='ink';
  player.dataset.surface='ink';
  player.style.setProperty('--dock-tint','#191a1e');
  return changed;
 }
 function sample(){
  const img=mini.querySelector('img');
  player.style.removeProperty('--record-hue');
  if(!img?.naturalWidth)return;
  try{
   const canvas=document.createElement('canvas');canvas.width=canvas.height=24;
   const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,24,24);
   const {colors}=sonicColor.sample(ctx.getImageData(0,0,24,24).data);
   if(colors[0]?.weight>.5)player.style.setProperty('--record-hue',colors[0].H.toFixed(2));
  }catch{ /* Remote artwork may be unavailable to canvas. */ }
 }
 if(mini){
  new MutationObserver(sample).observe(mini,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
  mini.addEventListener('load',sample,true);sample();
 }
 // Magnet keeps the same player and transport alive across dialog changes.
 const minimize=document.createElement('button'),restore=document.createElement('button');
 function control(button,id,label){
  button.type='button';button.id=id;button.title=label;button.setAttribute('aria-label',label);
 }
 control(minimize,'dock-minimize','Minimize player');
 control(restore,'dock-restore','Expand player');
 window.musicPlayerIcons.set(player.querySelector('.player-more > summary'),'more');
 window.musicPlayerIcons.set(minimize,'minimize');
 player.querySelector('.player-utilities').append(minimize);
 player.append(restore);
 const range=player.querySelector('#spotify-progress');
 function mirror(){
  const img=mini?.querySelector('img');
  if(img){const copy=img.cloneNode();copy.alt='';restore.replaceChildren(copy)}
  else restore.textContent='♫';
 }
 function progress(){restore.style.setProperty('--progress',range.style.getPropertyValue('--seek-fill')||'0%')}
 if(mini)new MutationObserver(mirror).observe(mini,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
 new MutationObserver(progress).observe(range,{attributes:true,attributeFilter:['style']});
 mirror();progress();
 // Preload a single 65 ms click without starting Web Audio on the animation thread.
 let audio;
 function prepareClick(){
  if(audio||document.getElementById('magnet-click')?.checked===false)return;
  audio=new Audio('magnet.wav');
  audio.preload='auto';
 }
 function clickSound(){
  if(document.getElementById('magnet-click')?.checked===false)return;
  prepareClick();
  audio.currentTime=0;
  audio.play().catch(()=>{});
 }
 window.requestIdleCallback(prepareClick);
 minimize.addEventListener('pointerenter',prepareClick);
 minimize.addEventListener('focus',prepareClick);
 let frame=0;
 const ease=n=>{n=Math.max(0,Math.min(1,n));return n*n*(3-2*n)};
 function magnet(close){
  if(frame)return;
  if(close){
   if(!audio)prepareClick();
   player.querySelectorAll('details[open]').forEach(d=>d.open=false);
  }
  // Stop the room's width morph before Magnet takes over.
  if(animation){animation.cancel();animation=null}
  partAnimations.forEach(a=>a.cancel());partAnimations=[];
  const start=performance.now(),duration=reduced.matches?0:390;
  let sounded=false;
  player.dataset.magnet='moving';
  function step(now){
   const t=duration?Math.min(1,Math.max(0,(now-start)/duration)):1;
   const phase=close?t:1-t,fold=ease((phase-.14)/.68),pull=ease(phase/.32);
   const spring=.075*Math.sin(2*Math.PI*ease((phase-.78)/.22));
   const set=(key,value)=>player.style.setProperty('--mag-'+key,String(value));
   set('fold',fold);set('pull',pull);set('height',1-.22*Math.sin(Math.PI*fold)-spring);
   set('art',ease((fold-.36)/.64));set('controls',1-ease(fold*4));
   if(close&&!sounded&&phase>=.82){sounded=true;clickSound()}
   if(t<1){frame=requestAnimationFrame(step);return}
   frame=0;
   if(close)player.dataset.magnet='closed';else delete player.dataset.magnet;
   (close?restore:minimize).focus({preventScroll:true});
   last=snapshot();
  }
  step(start);
 }
 minimize.onclick=()=>magnet(true);
 restore.onclick=()=>magnet(false);
 function snapshot(){if(!visible())return null;const rect=player.getBoundingClientRect(),style=getComputedStyle(player);return {width:rect.width,height:rect.height,tint:style.getPropertyValue('--dock-tint').trim(),parts:parts.map(selector=>{const node=player.querySelector(selector),value=node?getComputedStyle(node):null;return {selector,opacity:value?Number(value.opacity):0,translate:value?.translate||'none'};})};}
 function setAccess(){for(const [selector,hidden]of [['#spotify-listening-open',player.classList.contains('dock-focused')]]){const node=player.querySelector(selector);if(node){node.inert=hidden;node.setAttribute('aria-hidden',String(hidden));}}}
 function sync(){scheduled=0;let before=animation?(snapshot()||last):last;if(before&&!animation&&partAnimations.some(a=>a.playState==='running')){const live=snapshot();if(live)before={...before,parts:live.parts};}
  if(animation){animation.cancel();animation=null;}partAnimations.forEach(a=>a.cancel());partAnimations=[];
  stack=stack.filter(d=>d.open);document.querySelectorAll('dialog[open]').forEach(d=>{if(!stack.includes(d))stack.push(d);});const host=stack.at(-1);
  document.body.classList.toggle('has-player-window',!!host);document.querySelectorAll('dialog.player-host').forEach(d=>{if(d!==host)d.classList.remove('player-host');});
  if(host){host.classList.add('player-host');if(player.parentElement!==host)host.append(player);}else if(player.previousSibling!==home)home.after(player);
  const switched=palette();setAccess();
  if(player.dataset.magnet){last=null;return}
  const after=snapshot();if(!after){last=null;return;}
  const changed=before&&(Math.abs(before.width-after.width)>.5||Math.abs(before.height-after.height)>.5||before.tint!==after.tint);
  if(changed&&!reduced.matches){const own=player.animate([{'--dock-width':before.width+'px','--dock-height':before.height+'px','--dock-tint':switched?after.tint:before.tint},{'--dock-width':after.width+'px','--dock-height':after.height+'px','--dock-tint':after.tint}],{duration:650,easing:'cubic-bezier(.22,.78,.18,1)'});animation=own;own.finished.then(()=>{if(animation===own){animation=null;last=snapshot();}}).catch(()=>{});}
  if(before&&!reduced.matches){for(const part of before.parts){const node=player.querySelector(part.selector);if(!node)continue;const hidden=part.selector==='#spotify-listening-open'?player.classList.contains('dock-focused'):player.classList.contains('dock-no-art');const opacity=hidden?0:1,translate=part.selector==='#spotify-listening-open'&&hidden?'-10px 0px':'0px 0px';if(Math.abs(part.opacity-opacity)>.01)partAnimations.push(node.animate([{opacity:part.opacity,translate:part.translate},{opacity,translate}],{duration:300,easing:'cubic-bezier(.22,.78,.18,1)'}));}}
  last=after;
 }
 function schedule(){if(!scheduled)scheduled=requestAnimationFrame(sync);}
 new MutationObserver(records=>{let changed=false;for(const r of records){const d=r.target;if(d.tagName!=='DIALOG')continue;changed=true;if(d.open){stack=stack.filter(item=>item!==d);stack.push(d);}else stack=stack.filter(item=>item!==d);}if(changed){if(scheduled)cancelAnimationFrame(scheduled);scheduled=0;sync();}}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
 new MutationObserver(schedule).observe(player,{attributes:true,attributeFilter:['class','hidden']});
 new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 const room=document.querySelector('#listening-view');if(room)new MutationObserver(schedule).observe(room,{attributes:true,attributeFilter:['style']});
 const message=player.querySelector('#spotify-player-message');if(message)new MutationObserver(schedule).observe(message,{childList:true,subtree:true,characterData:true});
 new ResizeObserver(()=>{if(player.dataset.magnet||!visible())return;const height=Math.ceil(player.getBoundingClientRect().height);if(height!==measuredHeight){measuredHeight=height;document.documentElement.style.setProperty('--player-height',height+'px');}}).observe(player);
 document.addEventListener('click',e=>{for(const menu of document.querySelectorAll('.player-more[open],.spotify-more[open]'))if(!menu.contains(e.target)||e.target.closest('button'))menu.open=false;});
 reduced.addEventListener('change',schedule);transparent.addEventListener('change',schedule);addEventListener('resize',schedule);sync();
})();
