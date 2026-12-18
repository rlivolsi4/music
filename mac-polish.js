// Keyboard conventions, restrained feedback, and protection for unfinished edits.
(()=>{
 const $=s=>document.querySelector(s),baselines=new Map();let pending=null,lastFocus=null;
 function state(kind){if(kind==='song')return JSON.stringify(Object.fromEntries(new FormData(songForm)));const names=['album','artist','year','genre','notes','weedStatus','lastListenedOn','listeningFormat','personalConnection','r0','r1','r2','r3','r4'];const values=Object.fromEntries(names.map(n=>[n,form.elements[n].type==='checkbox'?form.elements[n].checked:form.elements[n].value]));return JSON.stringify({values,trackAnnotations,trackNotes,trackRatings,notesFormat,coverOrigin,catalogUrl,catalogAlbumId,albumTracks,favorites:editing?null:albumFavoriteOverrides});}
 const editor=kind=>$(kind==='song'?'#song-editor':'#editor'),dirty=kind=>{const baseline=baselines.get(kind);return !!baseline&&(baseline.value!==state(kind)||(kind==='album'&&baseline.cover!==coverData));};
 $('#save').addEventListener('click',event=>{
  if(editing&&!dirty('album')&&!$('#save').disabled){
   event.preventDefault();editor('album').close();
  }
 });
 function feedback(){if(!$('#editor').open)return;const label=$('#album-save-state');
 const changed=dirty('album'),clean=editing&&!changed&&!$('#save').disabled;
 $('#save').classList.toggle('is-clean',!!clean);
 const caption=clean?'Done':editing?'Save changes':'Add album';
 if(!$('#save').disabled&&$('#save').textContent!==caption)$('#save').textContent=caption;
 const status=$('#save').disabled?'Saving…':changed?'Unsaved changes':editing?'All changes saved':'New album';if(label.textContent!==status)label.textContent=status;label.classList.toggle('has-edits',changed);}
 function requestClose(kind){if((kind==='album'?$('#save'):songForm.querySelector('[type=submit]')).disabled)return;if(!dirty(kind)){editor(kind).close();return;}pending=kind;lastFocus=document.activeElement;$('#unsaved-dialog').showModal();}
 function keep(){const target=lastFocus;pending=null;$('#unsaved-dialog').close();if(target?.isConnected)target.focus();}
 window.musicPolish={isDirty:dirty,changed:feedback,capture:kind=>({value:state(kind),cover:kind==='album'?coverData:null}),saved(kind,snapshot){if(kind==='album'&&editing){const value=JSON.parse(snapshot.value);value.favorites=null;snapshot={...snapshot,value:JSON.stringify(value)};}baselines.set(kind,snapshot);feedback();},opened(kind){baselines.set(kind,{value:state(kind),cover:kind==='album'?coverData:null});feedback();}};
 $('#close').onclick=()=>requestClose('album');$('#song-close').onclick=()=>requestClose('song');
 for(const kind of ['album','song']){editor(kind).addEventListener('cancel',e=>{e.preventDefault();requestClose(kind);});editor(kind).addEventListener('close',()=>baselines.delete(kind));}
 $('#keep-editing').onclick=keep;$('#unsaved-dialog').addEventListener('cancel',e=>{e.preventDefault();keep();});
 $('#discard-edits').onclick=()=>{const kind=pending;pending=null;$('#unsaved-dialog').close();if(kind)editor(kind).close();};
 $('#save-edits').onclick=()=>{const kind=pending;pending=null;$('#unsaved-dialog').close();if(kind)(kind==='song'?songForm:form).requestSubmit();};
 form.addEventListener('submit',feedback);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')){const search=!$('#songs-page').hidden?$('#song-search'):!$('#albums-page').hidden?$('#search'):null;if(search&&document.activeElement===search&&search.value){e.preventDefault();search.value='';search.dispatchEvent(new Event('input',{bubbles:true}));}return;}if(!(e.metaKey||e.ctrlKey))return;const top=['#track-collection-dialog','#lyrics-dialog','#listening-view','#spotify-matches','#spotify-settings','#whats-new-dialog','#updates-dialog','#duplicate-dialog','#unsaved-dialog','#compare-dialog','#song-editor','#editor','#sync-dialog'].map($).find(d=>d?.open);const save=e.key==='Enter'||e.key.toLowerCase()==='s';if(save&&top){if(['unsaved-dialog','duplicate-dialog'].includes(top.id)){e.preventDefault();e.stopImmediatePropagation();return;}if(['editor','song-editor','track-collection-dialog'].includes(top.id)){e.preventDefault();e.stopImmediatePropagation();const activeForm=top.id==='track-collection-dialog'?top.querySelector('form'):top.id==='editor'?form:songForm;if(!activeForm.querySelector('[type=submit]').disabled){if(e.key.toLowerCase()==='s'&&top.id!=='track-collection-dialog'){let submitter=activeForm.querySelector('[data-save-in-place]');if(!submitter){submitter=document.createElement('button');submitter.type='submit';submitter.hidden=true;submitter.dataset.saveInPlace='true';activeForm.append(submitter);}activeForm.requestSubmit(submitter);}else activeForm.requestSubmit();}return;}}if(e.key.toLowerCase()==='n'&&!top&&!e.altKey&&!e.shiftKey){e.preventDefault();e.stopImmediatePropagation();$('#add').click();return;}if(e.key.toLowerCase()==='f'&&!top){if($('#songs-page').hidden&&$('#albums-page').hidden)$('#nav-albums').click();const search=!$('#songs-page').hidden?$('#song-search'):$('#search');if(search){e.preventDefault();search.focus();search.select();}}},true);
})();
