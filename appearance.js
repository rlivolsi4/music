// Apply before the first paint. Appearance is a device preference, never library data.
(()=>{
 const choices=['archival','cabin','amethyst','porcelain','after-hours','rosewater','glacier','navy-gold','blackout'];let current='archival';try{const saved=localStorage.getItem('musicbook.appearance');if(saved==='olive-bramble')current='rosewater';else if(choices.includes(saved))current=saved;}catch{}
 let surprises=false;try{surprises=localStorage.getItem('musicbook.surprises.opt-in')==='on';}catch{}
 window.musicSurprisesEnabled=()=>surprises;
 document.documentElement.dataset.theme=current;document.documentElement.dataset.sidebar='collapsed';
 document.addEventListener('DOMContentLoaded',()=>{
  const surprisesToggle=document.querySelector('#album-surprises');surprisesToggle.checked=surprises;surprisesToggle.onchange=()=>{surprises=surprisesToggle.checked;if(!surprises)window.musicEasterEggs?.dismiss();try{localStorage.setItem('musicbook.surprises.opt-in',surprises?'on':'off');document.querySelector('#appearance-status').textContent='Saved on this Mac';}catch{document.querySelector('#appearance-status').textContent='Applied for this session';}};
  const quick=[];const skins=document.querySelector('#settings-skins');for(const [i,value] of choices.entries()){const label=['Archival','RL','NATE','Porcelain','After Hours','Rosewater','Glacier','Navy &amp; Gold','Blackout'][i];const b=document.createElement('button');b.type='button';b.dataset.skin=value;b.innerHTML='<span class=skin-swatch aria-hidden=true></span><span>'+label+'</span>';b.onclick=()=>apply(value);skins.append(b);quick.push(b);}
  function reflect(){for(const b of quick)b.setAttribute('aria-pressed',String(b.dataset.skin===current));}
  function apply(value){if(!choices.includes(value))return;const changed=current!==value;current=value;document.documentElement.dataset.theme=value;reflect();try{localStorage.setItem('musicbook.appearance',value);document.querySelector('#appearance-status').textContent='Saved on this Mac';}catch{document.querySelector('#appearance-status').textContent='Applied for this session';}if(changed)document.dispatchEvent(new CustomEvent('musicbook-theme-change',{detail:{theme:value}}));}
  reflect();
 });
})();
