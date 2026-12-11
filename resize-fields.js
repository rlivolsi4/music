// Conistent vertical resize affordance for editable fields and the album notes card.
(()=>{
 const attached=new WeakSet();
 function attach(field){if(attached.has(field))return;attached.add(field);
  const panel=field.matches('[data-resizable-panel]');let host=field;
  if(!panel){host=document.createElement('div');host.className='resizable-field';field.before(host);host.append(field);}
  const grip=document.createElement('div');grip.className='field-resize-grip';grip.tabIndex=0;grip.setAttribute('role','separator');grip.setAttribute('aria-orientation','horizontal');
  const name=field.getAttribute('aria-label')||field.labels?.[0]?.textContent?.trim()||'notes';grip.setAttribute('aria-label','Resize '+name.replace(/\s+/g,' ').slice(0,70));host.append(grip);
  function bounds(){return {min:Math.max(70,parseFloat(getComputedStyle(field).minHeight)||70),max:1200};}
  function setHeight(value){const {min,max}=bounds(),height=Math.max(min,Math.min(max,value));field.style.height=height+'px';grip.setAttribute('aria-valuemin',String(min));grip.setAttribute('aria-valuemax',String(max));grip.setAttribute('aria-valuenow',String(Math.round(height)));}
  let drag=null;
  grip.addEventListener('pointerdown',e=>{if(e.button!==0||field.disabled||field.readOnly)return;e.preventDefault();drag={y:e.clientY,height:field.getBoundingClientRect().height};grip.setPointerCapture(e.pointerId);host.classList.add('is-resizing');});
  grip.addEventListener('pointermove',e=>{if(drag)setHeight(drag.height+e.clientY-drag.y);});
  function stop(){drag=null;host.classList.remove('is-resizing');}grip.addEventListener('pointerup',stop);grip.addEventListener('pointercancel',stop);grip.addEventListener('lostpointercapture',stop);
  grip.addEventListener('keydown',e=>{if(field.disabled||field.readOnly||!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();const {min,max}=bounds();setHeight(e.key==='Home'?min:e.key==='End'?max:field.getBoundingClientRect().height+(e.key==='ArrowDown'?30:-30));});
 }
 function scan(root){if(root.nodeType!==1&&root!==document)return;if(root.matches?.('textarea,[data-resizable-panel]'))attach(root);root.querySelectorAll('textarea,[data-resizable-panel]').forEach(attach);}
 scan(document);new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)scan(node);}).observe(document.body,{childList:true,subtree:true});
})();
