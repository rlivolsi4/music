// One interactive dock, anchored to the window rather than the sidebar.
(()=>{
 const player=document.querySelector('#spotify-player');if(!player)return;
 const home=document.createComment('Player dock home');player.before(home);player.classList.add('anchored-glass');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),transparent=matchMedia('(prefers-reduced-transparency: reduce)');
 let stack=[],animation=null,partAnimations=[],last=null,scheduled=0,measuredHeight=0;
 const parts=['#spotify-listening-open','#lyrics-now','#spotify-mini-cover'];
 const visible=()=>!player.hidden&&player.getClientRects().length>0;
 function snapshot(){if(!visible())return null;const rect=player.getBoundingClientRect(),style=getComputedStyle(player);return {width:rect.width,height:rect.height,tint:style.getPropertyValue('--dock-tint').trim(),parts:parts.map(selector=>{const node=player.querySelector(selector),value=node?getComputedStyle(node):null;return {selector,opacity:value?Number(value.opacity):0,translate:value?.translate||'none'};})};}
 function setAccess(){for(const [selector,hidden]of [['#spotify-listening-open',player.classList.contains('dock-focused')],['#lyrics-now',player.classList.contains('dock-hide-lyrics')]]){const node=player.querySelector(selector);if(node){node.inert=hidden;node.setAttribute('aria-hidden',String(hidden));}}}
 function sync(){scheduled=0;let before=animation?(snapshot()||last):last;if(before&&!animation&&partAnimations.some(a=>a.playState==='running')){const live=snapshot();if(live)before={...before,parts:live.parts};}
  if(animation){animation.cancel();animation=null;}partAnimations.forEach(a=>a.cancel());partAnimations=[];
  stack=stack.filter(d=>d.open);document.querySelectorAll('dialog[open]').forEach(d=>{if(!stack.includes(d))stack.push(d);});const host=stack.at(-1);
  document.body.classList.toggle('has-player-window',!!host);document.querySelectorAll('dialog.player-host').forEach(d=>{if(d!==host)d.classList.remove('player-host');});
  if(host){host.classList.add('player-host');if(player.parentElement!==host)host.append(player);}else if(player.previousSibling!==home)home.after(player);
  const panel=getComputedStyle(player).getPropertyValue('--theme-panel').trim()||'#18211b';player.style.setProperty('--dock-tint',transparent.matches?panel:`color-mix(in srgb, ${panel} 84%, transparent)`);setAccess();
  const after=snapshot();if(!after){last=null;return;}
  const changed=before&&(Math.abs(before.width-after.width)>.5||Math.abs(before.height-after.height)>.5||before.tint!==after.tint);
  if(changed&&!reduced.matches){const own=player.animate([{'--dock-width':before.width+'px','--dock-height':before.height+'px','--dock-tint':before.tint},{'--dock-width':after.width+'px','--dock-height':after.height+'px','--dock-tint':after.tint}],{duration:650,easing:'cubic-bezier(.22,.78,.18,1)'});animation=own;own.finished.then(()=>{if(animation===own){animation=null;last=snapshot();}}).catch(()=>{});}
  if(before&&!reduced.matches){for(const part of before.parts){const node=player.querySelector(part.selector);if(!node)continue;const hidden=part.selector==='#spotify-listening-open'?player.classList.contains('dock-focused'):part.selector==='#lyrics-now'?player.classList.contains('dock-hide-lyrics'):player.classList.contains('dock-no-art');const opacity=hidden?0:1,translate=part.selector==='#spotify-listening-open'&&hidden?'-10px 0px':'0px 0px';if(Math.abs(part.opacity-opacity)>.01)partAnimations.push(node.animate([{opacity:part.opacity,translate:part.translate},{opacity,translate}],{duration:300,easing:'cubic-bezier(.22,.78,.18,1)'}));}}
  last=after;
 }
 function schedule(){if(!scheduled)scheduled=requestAnimationFrame(sync);}
 new MutationObserver(records=>{let changed=false;for(const r of records){const d=r.target;if(d.tagName!=='DIALOG')continue;changed=true;if(d.open){stack=stack.filter(item=>item!==d);stack.push(d);}else stack=stack.filter(item=>item!==d);}if(changed){if(scheduled)cancelAnimationFrame(scheduled);scheduled=0;sync();}}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
 new MutationObserver(schedule).observe(player,{attributes:true,attributeFilter:['class','hidden']});
 new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 const room=document.querySelector('#listening-view');if(room)new MutationObserver(schedule).observe(room,{attributes:true,attributeFilter:['style']});
 const message=player.querySelector('#spotify-player-message');if(message)new MutationObserver(schedule).observe(message,{childList:true,subtree:true,characterData:true});
 new ResizeObserver(()=>{if(!visible())return;const height=Math.ceil(player.getBoundingClientRect().height);if(height!==measuredHeight){measuredHeight=height;document.documentElement.style.setProperty('--player-height',height+'px');}}).observe(player);
 document.addEventListener('click',e=>{for(const menu of document.querySelectorAll('.player-more[open],.spotify-more[open]'))if(!menu.contains(e.target)||e.target.closest('button'))menu.open=false;});
 reduced.addEventListener('change',schedule);transparent.addEventListener('change',schedule);addEventListener('resize',schedule);sync();
})();
