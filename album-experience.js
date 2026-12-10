(()=>{
 const editor=document.querySelector('#editor'),expand=document.querySelector('#expand-album'),notes=document.querySelector('#review-notes');
 const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');let motion=[];
 function cancelMotion(){motion.forEach(a=>a.cancel());motion=[];editor.classList.remove('album-transitioning');}
 function setExpanded(value,animate=true){
  if(editor.classList.contains('album-expanded')===value){if(!animate)cancelMotion();return;}
  const before=editor.getBoundingClientRect(),art=document.querySelector('#cover-preview'),beforeArt=art.getBoundingClientRect();cancelMotion();
  editor.classList.toggle('album-expanded',value);expand.setAttribute('aria-pressed',String(value));expand.setAttribute('aria-label',value?'Exit expanded album view':'Expand album');expand.title=value?'Exit expanded album view':'Expand album';expand.textContent=value?'⤡':'⤢';
  if(!animate||!editor.open||reducedMotion.matches)return;
  const after=editor.getBoundingClientRect(),afterArt=art.getBoundingClientRect(),options={duration:380,easing:'cubic-bezier(.22,.72,.22,1)'};editor.classList.add('album-transitioning');
  motion=[editor.animate([{width:before.width+'px',height:before.height+'px',maxHeight:Math.max(before.height,after.height)+'px',maxWidth:Math.max(before.width,after.width)+'px'},{width:after.width+'px',height:after.height+'px',maxHeight:Math.max(before.height,after.height)+'px',maxWidth:Math.max(before.width,after.width)+'px'}],options),art.animate([{width:beforeArt.width+'px',minWidth:beforeArt.width+'px'},{width:afterArt.width+'px',minWidth:afterArt.width+'px'}],options),document.querySelector('#editor .sheet-scroll').animate([{opacity:.35},{opacity:1}],{duration:300,easing:'ease-out'})];
  const frame=motion[0];frame.finished.then(()=>{if(motion[0]===frame){motion=[];editor.classList.remove('album-transitioning');}}).catch(()=>{});
 }
 reducedMotion.addEventListener('change',e=>{if(e.matches)cancelMotion();});editor.addEventListener('close',cancelMotion);
 window.albumExperience={reset:(expanded=false)=>setExpanded(expanded,false),collapse:()=>setExpanded(false)};expand.onclick=()=>setExpanded(!editor.classList.contains('album-expanded'));
 function emphasis(marker){const start=notes.selectionStart,end=notes.selectionEnd,value=notes.value,selected=value.slice(start,end);let replacement,from=start,to=end,offset=marker.length;if(selected.startsWith(marker)&&selected.endsWith(marker)&&selected.length>marker.length*2){replacement=selected.slice(marker.length,-marker.length);offset=0;}else if(value.slice(start-marker.length,start)===marker&&value.slice(end,end+marker.length)===marker){from=start-marker.length;to=end+marker.length;replacement=selected;offset=0;}else replacement=marker+(selected||'text')+marker;
 notes.focus({preventScroll:true});notes.setSelectionRange(from,to);if(!document.execCommand('insertText',false,replacement))notes.setRangeText(replacement,from,to,'end');notes.setSelectionRange(from+offset,from+replacement.length-offset);notesFormat='markdown';notes.dispatchEvent(new Event('input',{bubbles:true}));}
 document.querySelector('#review-bold').onclick=()=>emphasis('**');document.querySelector('#review-italic').onclick=()=>emphasis('_');notes.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&['b','i'].includes(e.key.toLowerCase())){e.preventDefault();emphasis(e.key.toLowerCase()==='b'?'**':'_');}});
})();

(()=>{const panel=document.querySelector('#album-details'),edit=document.querySelector('#edit-album-details');function close(){panel.hidden=true;edit.setAttribute('aria-expanded','false');document.querySelector('#album-options summary').focus();}edit.onclick=()=>{document.querySelector('#album-options').open=false;panel.hidden=false;edit.setAttribute('aria-expanded','true');panel.scrollIntoView({block:'nearest',behavior:'smooth'});panel.querySelector('input').focus({preventScroll:true});};document.querySelector('#album-details-done').onclick=close;document.querySelector('#change-artwork').onclick=()=>document.querySelector('#cover-file').click();})();

// Album identity and score share a header; the review keeps a single resize grip.
(()=>{
 const editor=document.querySelector('#editor'),scroll=editor.querySelector('.sheet-scroll');
 const hero=document.createElement('div');hero.className='album-dossier-header';
 const identity=scroll.querySelector('.album-identity'),copy=document.createElement('div');copy.className='album-dossier-copy';
 scroll.prepend(hero);hero.append(identity);
 for(const selector of ['.metadata-line','.spotify-album-actions','.listening-choice']){const node=scroll.querySelector(selector);if(node)copy.append(node);}
 identity.append(copy);const fields=identity.querySelector('.identity-fields');copy.prepend(fields);
 const summary=document.createElement('section');summary.className='album-score-summary';summary.setAttribute('aria-label','Overall album rating');summary.append(scroll.querySelector('.overview-top'));hero.append(summary);
 const criteria=document.createElement('div');criteria.className='criteria-heading';criteria.textContent='CRITERIA BREAKDOWN';document.querySelector('#rating-overview').prepend(criteria);
 const review=document.querySelector('#album-review');review.dataset.resizablePanel='true';review.style.height='420px';
})();

// The optional connection uses the same controls as the five scored criteria.
document.querySelector('#ratings').append(document.querySelector('#connection-rating'));
