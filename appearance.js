// Apply before the first paint. Appearance is a device preference, never library data.
(()=>{
 const choices=['archival','archival-dark','after-hours','cabin','amethyst','rosewater','glacier','navy-gold','blackout'];let current='archival';try{const saved=localStorage.getItem('musicbook.appearance');if(saved==='porcelain')localStorage.setItem('musicbook.appearance',current);else if(saved==='olive-bramble')current='rosewater';else if(choices.includes(saved))current=saved;}catch{}
 let surprises=false;try{surprises=localStorage.getItem('musicbook.surprises.opt-in')==='on';}catch{}
 window.musicSurprisesEnabled=()=>surprises;
 document.documentElement.dataset.theme=current;const root=document.documentElement;
 const narrow=matchMedia('(max-width: 1099px)');
 let preferred;
 try{preferred=localStorage.getItem('musicbook.sidebar.layout')}catch{}
 function layout(){
  const expanded=preferred?preferred==='expanded':!narrow.matches;
  root.dataset.sidebar=expanded?'expanded':'collapsed';
  const toggle=document.getElementById('sidebar-toggle');
  toggle?.setAttribute('aria-expanded',String(expanded));
  toggle?.setAttribute('aria-label',expanded?'Collapse sidebar':'Expand sidebar');
 }
 layout();
 narrow.addEventListener('change',layout);
 document.addEventListener('DOMContentLoaded',()=>{
  document.getElementById('sidebar-toggle').onclick=()=>{
   preferred=root.dataset.sidebar==='expanded'?'collapsed':'expanded';
   layout();
   try{localStorage.setItem('musicbook.sidebar.layout',preferred)}catch{}
  };
  layout();
 });
 document.addEventListener('DOMContentLoaded',()=>{
  const surprisesToggle=document.querySelector('#album-surprises');surprisesToggle.checked=surprises;surprisesToggle.onchange=()=>{surprises=surprisesToggle.checked;if(!surprises)window.musicEasterEggs?.dismiss();try{localStorage.setItem('musicbook.surprises.opt-in',surprises?'on':'off');document.querySelector('#appearance-status').textContent='Saved on this Mac';}catch{document.querySelector('#appearance-status').textContent='Applied for this session';}};
  const quick=[];const skins=document.querySelector('#settings-skins');for(const [i,value] of choices.entries()){const label=['Archival Light','Archival Dark','After Hours','RL','NATE','Rosewater','Glacier','Navy &amp; Gold','Blackout'][i];const b=document.createElement('button');b.type='button';b.dataset.skin=value;b.innerHTML='<span class=skin-swatch aria-hidden=true></span><span>'+label+'</span>';b.onclick=()=>apply(value);skins.append(b);quick.push(b);}
  function reflect(){for(const b of quick)b.setAttribute('aria-pressed',String(b.dataset.skin===current));}
  function apply(value){if(!choices.includes(value))return;const changed=current!==value;current=value;document.documentElement.dataset.theme=value;reflect();try{localStorage.setItem('musicbook.appearance',value);document.querySelector('#appearance-status').textContent='Saved on this Mac';}catch{document.querySelector('#appearance-status').textContent='Applied for this session';}if(changed)document.dispatchEvent(new CustomEvent('musicbook-theme-change',{detail:{theme:value}}));}
  reflect();
 });
})();

// Delayed placeholders are owned by a single request per region.
(()=>{
 const pending=new WeakMap();
 function cancel(region){pending.get(region)?.()}
 function begin(region,shape='lines'){
  cancel(region);
  const timer=setTimeout(()=>{
   region.dataset.skeleton=shape;
  },180);
  region.setAttribute('aria-busy','true');
  function finish(){
   if(pending.get(region)!==finish)return;
   clearTimeout(timer);
   pending.delete(region);
   delete region.dataset.skeleton;
   region.removeAttribute('aria-busy');
  }
  pending.set(region,finish);
  return finish;
 }
 window.musicLoading={begin,cancel};
})();
