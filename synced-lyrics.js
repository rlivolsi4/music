(()=>{
 const $=s=>document.querySelector(s),root=$('#lyrics-lines');if(!root||!window.sonicallyLyricTiming)return;
 const {indexAt}=window.sonicallyLyricTiming,norm=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
 const controls=document.createElement('span');controls.className='lyric-sync-controls';const follow=document.createElement('button');follow.type='button';follow.id='lyric-sync-follow';follow.setAttribute('role','switch');follow.textContent='Follow lyrics';follow.setAttribute('aria-controls','lyrics-lines');controls.append(follow);$('.lyrics-version-bar').append(controls);controls.hidden=true;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');let state=window.musicSpotify?.getState()||{},loaded=null,timings=[],buttons=[],following=true,lastTime=null,lastScrollTime=null,matched=false;
 function clearHighlight(){stopGlide();for(const button of buttons){button?.classList.remove('lyric-current');button?.removeAttribute('aria-current');}lastTime=null;lastScrollTime=null;root.classList.remove('lyrics-synced');}
 function visible(){return !!loaded&&!document.hidden&&($('#lyrics-dialog').open||$('#listening-view').open&&document.querySelector('.room-workspace')?.dataset.tab==='lyrics')&&root.getClientRects().length>0;}
 let clock=null;
 function lyricPosition(){
  const elapsed=(Number(state.progress)||0)+(state.playing?Math.max(0,Date.now()-(state.receivedAt||Date.now())):0);
  return Math.min(state.item?.duration||Infinity,elapsed)+window.sonicallyLyricTiming.LEAD_MS;
 }
 // Playback and seek events reschedule immediately. Between events, wake at the next line.
 function updateClock(){
  clearTimeout(clock);clock=null;
  if(!state.playing||!timings.length||!visible()||!matching())return;
  const position=lyricPosition(),next=timings[indexAt(timings,position)+1];
  if(!next)return;
  const delay=Math.max(10,Math.min(1000,Math.ceil(next.time-position)));
  clock=setTimeout(()=>{tick();updateClock()},delay);
 }
 function matching(){return window.sonicallyLyricTiming.matches(state,loaded?.target);}
 function reflect(){
  const hidden=!loaded||!timings.length||!matched;
  if(controls.hidden!==hidden)controls.hidden=hidden;
  const active=following&&!hidden;
  if(root.classList.contains('lyrics-following')!==active)root.classList.toggle('lyrics-following',active);
  const checked=String(following);
  if(follow.getAttribute('aria-checked')===checked)return;
  follow.setAttribute('aria-checked',checked);
  follow.title=following?'Pause automatic scrolling':'Jump to the current line and follow playback';
 }
 const hint=document.querySelector('.lyrics-instruction');
 if(hint)hint.hidden=localStorage.getItem('sonically.lyricHint')==='seen';
 let glide=null;
 function stopGlide(){
  if(glide)cancelAnimationFrame(glide.frame);
  glide=null;
 }
 function suspend(){if(!loaded)return;stopGlide();following=false;reflect();}
 function scrollToLine(button,nextGap=Infinity){
  const parent=loaded.inline?$('#room-content'):$('#lyrics-dialog');
  const max=parent.scrollHeight-parent.clientHeight;
  if(max<=0){stopGlide();return}
  const start=parent.scrollTop;
  const offset=button.getBoundingClientRect().top-parent.getBoundingClientRect().top;
  const target=Math.max(0,Math.min(max,start+offset-parent.clientHeight*(loaded.inline ? .23 : .36)));
  if(glide?.parent===parent&&Math.abs(glide.target-target)<1)return;
  const velocity=glide?.parent===parent?glide.velocity:0;
  stopGlide();
  const distance=target-start;
  if(motion.matches||Math.abs(distance)<1){
   parent.scrollTop=target;return;
  }
  // A cubic with zero final speed. Carry forward velocity through quick lines,
  // limited to keep the curve monotone even after a seek or resize.
  const duration=Math.min(860,Math.max(460,nextGap*1.15));
  const slope=Math.max(0,Math.min(2.5,velocity*duration/distance));
  const from=performance.now();
  const move=glide={parent,target,velocity,frame:0};
  function step(now){
   if(!following||!$('#lyrics-compose').hidden||!$('#lyrics-choices').hidden){
    stopGlide();return;
   }
   const t=Math.min(1,Math.max(0,(now-from)/duration)),u=1-t;
   const fraction=t*t*(3-2*t)+slope*t*u*u;
   move.velocity=distance/duration*(6*t*u+slope*u*(1-3*t));
   parent.scrollTop=start+distance*fraction;
   if(t<1)move.frame=requestAnimationFrame(step);
   else glide=null;
  }
  move.frame=requestAnimationFrame(step);
 }
 motion.addEventListener('change',()=>{
  if(motion.matches&&glide){glide.parent.scrollTop=glide.target;stopGlide()}
 });
 function tick(force=false){if(!visible())return;if(!timings.length){clearHighlight();matched=false;reflect();return;}const previous=matched;matched=matching();if(!matched){if(previous)clearHighlight();reflect();return;}root.classList.add('lyrics-synced');reflect();const index=indexAt(timings,lyricPosition()),time=index>=0?timings[index].time:null;
 if(force||!previous||time!==lastTime){for(let i=0;i<buttons.length;i++){const current=time!==null&&timings[i].time===time&&!!timings[i].text.trim();buttons[i]?.classList.toggle('lyric-current',current);if(current)buttons[i]?.setAttribute('aria-current','true');else buttons[i]?.removeAttribute('aria-current');}lastTime=time;}
 if(following&&!window.musicLyrics?.hasDraft()&&$('#lyrics-compose').hidden&&$('#lyrics-choices').hidden&&(force||time!==lastScrollTime)){const first=timings.findIndex(r=>time!==null&&r.time===time&&r.text.trim());if(first>=0&&buttons[first]){scrollToLine(buttons[first],(timings[index+1]?.time??Infinity)-time);lastScrollTime=time;}}
 }
 let resizeTimer;
 new ResizeObserver(()=>{
  clearTimeout(resizeTimer);
  if(loaded?.inline&&following&&visible())resizeTimer=setTimeout(()=>{
   if(loaded?.inline&&following&&visible()&&!window.musicLyrics?.hasDraft()&&$('#lyrics-choices').hidden){
    const line=root.querySelector('.lyric-current');
    if(line)scrollToLine(line);
   }
  },90);
 }).observe($('#room-content'));
 root.addEventListener('click',event=>{if(event.target.closest('.lyrics-line')){suspend();if(hint)hint.hidden=true;localStorage.setItem('sonically.lyricHint','seen')}});
 follow.onclick=()=>{if(following){suspend();return}following=true;reflect();tick(true);};
 document.addEventListener('sonically-lyrics-reset',()=>{clearHighlight();loaded=null;timings=[];buttons=[];matched=false;reflect();updateClock();});
 document.addEventListener('sonically-lyrics-render',event=>{clearHighlight();loaded=event.detail;timings=Array.isArray(loaded.record.timings)?loaded.record.timings:[];buttons=[];for(const node of root.querySelectorAll('[data-line]'))buttons[Number(node.dataset.line)]=node;following=true;lastTime=null;lastScrollTime=null;matched=false;reflect();tick(true);updateClock();});
 document.addEventListener('musicbook-playback',event=>{state=event.detail;tick();updateClock();});
 document.addEventListener('musicbook-room-tab',()=>{if(visible())tick(true);else stopGlide();updateClock();});
 for(const parent of [$('#room-content'),$('#lyrics-dialog')]){parent.addEventListener('wheel',suspend,{passive:true});parent.addEventListener('touchmove',suspend,{passive:true});parent.addEventListener('keydown',event=>{if(event.target!==follow&&['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key))suspend();});parent.addEventListener('pointerdown',event=>{if(event.target===follow)return;if(event.target.closest('.lyrics-line,#lyrics-compose,.lyric-note-card')||event.clientX>=parent.getBoundingClientRect().right-15)suspend();});}
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick(true);else stopGlide();updateClock();});for(const dialog of [$('#lyrics-dialog'),$('#listening-view')])dialog.addEventListener('toggle',()=>{if(visible())tick();else stopGlide();updateClock()});
})();


// Keep the same version picker and switch when lyrics move between views.
(()=>{
 const room=document.querySelector('#listening-view'),tabs=room.querySelector('.room-tabs');
 const workspace=tabs.parentElement,viewport=room.querySelector('#room-content');
 const bar=document.querySelector('.lyrics-version-bar'),origin=document.createComment('version controls');
 bar.before(origin);
 const head=document.createElement('div');head.className='room-tools';
 tabs.before(head);head.append(tabs);
 const version=bar.querySelector('#lyrics-version-label'),picker=bar.querySelector('#lyrics-change-version');
 new MutationObserver(()=>{picker.title=version.textContent}).observe(version,{childList:true});
 const host=room.querySelector('#listening-lyrics-host'),choices=document.querySelector('#lyrics-choices');
 function attach(){
  const inline=host.contains(choices)&&!room.classList.contains('manual-review-room');
  if(inline&&bar.parentElement!==head)head.append(bar);
  else if(!inline&&bar.parentElement===head)origin.after(bar);
 }
 new MutationObserver(attach).observe(host,{childList:true});
 new MutationObserver(attach).observe(room,{attributes:true,attributeFilter:['class']});
 new MutationObserver(()=>{if(!choices.hidden&&host.contains(choices))viewport.scrollTop=0}).observe(choices,{attributes:true,attributeFilter:['hidden']});
 attach();
 for(const column of [viewport,room.querySelector('.listening-record')]){
  const lyrics=column===viewport;
  let last='';
  function update(){
   const enabled=room.open&&(!lyrics||workspace.dataset.tab==='lyrics');
   const remaining=enabled?column.scrollHeight-column.clientHeight-column.scrollTop:0;
   const bottom=remaining<=1?0:Math.min(lyrics?Math.min(108,column.clientHeight*.16):36,Math.ceil(remaining));
   const top=enabled&&lyrics?Math.min(76,column.clientHeight*.11,Math.max(0,Math.floor(column.scrollTop))):0;
   const mask=top||bottom?'linear-gradient(transparent,black '+top+'px,black calc(100% - '+bottom+'px),transparent)':'';
   if(last!==mask){column.style.maskImage=mask;last=mask}
  }
  column.addEventListener('scroll',update,{passive:true});
  const sizes=new ResizeObserver(update);
  sizes.observe(column);
  for(const el of column.children)sizes.observe(el);
  new MutationObserver(update).observe(column,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  new MutationObserver(update).observe(workspace,{attributes:true,attributeFilter:['data-tab']});
  room.addEventListener('close',update);
 }
})();
