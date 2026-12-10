// A single dock stays in its original viewport position. Reparenting only keeps
// it interactive above the browser's modal inert layer; its layout never changes.
(()=>{
 const player=document.querySelector('#spotify-player'),home=document.createComment('Player dock home');player.before(home);let stack=[];
 function position(){stack=stack.filter(d=>d.open);document.querySelectorAll('dialog[open]').forEach(d=>{if(!stack.includes(d))stack.push(d);});const host=stack.at(-1);document.body.classList.toggle('has-player-window',!!host);document.querySelectorAll('dialog.player-host').forEach(d=>{if(d!==host)d.classList.remove('player-host');});if(host){host.classList.add('player-host');if(player.parentElement!==host)host.append(player);}else if(player.previousSibling!==home)home.after(player);}
 new MutationObserver(records=>{for(const r of records){const d=r.target;if(d.tagName!=='DIALOG')continue;if(d.open){stack=stack.filter(item=>item!==d);stack.push(d);}else stack=stack.filter(item=>item!==d);}position();}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
 document.addEventListener('click',e=>{for(const menu of document.querySelectorAll('.player-more[open],.spotify-more[open]'))if(!menu.contains(e.target)||e.target.closest('button'))menu.open=false;});
 new ResizeObserver(()=>{if(!player.hidden)document.documentElement.style.setProperty('--player-height',Math.ceil(player.getBoundingClientRect().height)+'px');}).observe(player);position();
})();
