(()=>{
 const $=s=>document.querySelector(s),notes=window.musicReleaseNotes;let info=notes,poll=null;
 const title=$('#whats-new-title');title.textContent='What’s new in '+(window.sonicallyEdition?.name||'Sonically');$('#whats-new-version').textContent='VERSION '+notes.version;$('#whats-new-intro').textContent=notes.title;
 for(const [heading,text]of notes.items){const section=document.createElement('section'),h=document.createElement('h3'),p=document.createElement('p');h.textContent=heading;p.textContent=text;section.append(h,p);$('#whats-new-items').append(section);}
 function seen(){try{localStorage.setItem('musicbook.release-seen',info.installedVersion||notes.version);}catch{}}
 function showNotes(){if(document.querySelector('dialog[open]'))return;$('#whats-new-dialog').showModal();}
 $('#whats-new-open').onclick=showNotes;for(const id of ['whats-new-close','whats-new-done'])$('#'+id).onclick=()=>$('#whats-new-dialog').close();$('#whats-new-dialog').addEventListener('close',seen);
 async function paint(state){$('#updates-version').textContent=(window.sonicallyEdition?.name||'Sonically')+' · Version '+state.version;$('#updates-status').textContent=state.message||'Updates keep your record cabinet and listening history intact.';$('#updates-releases').hidden=!state.repository;$('#updates-check').disabled=['checking','downloading'].includes(state.phase);$('#updates-check').hidden=!state.repository;$('#updates-install').hidden=state.phase!=='ready';}
 async function status(){try{if(!window.music.updateStatus)throw Error('No handler registered');await paint(await window.music.updateStatus());}catch(e){$('#updates-status').textContent=window.musicFeedback.message(e);}}
 $('#updates-open').onclick=async()=>{if(document.querySelector('dialog[open]'))return;$('#updates-dialog').showModal();await status();poll=setInterval(status,1500);};$('#updates-close').onclick=()=>$('#updates-dialog').close();$('#updates-dialog').addEventListener('close',()=>{clearInterval(poll);poll=null;});
 $('#updates-check').onclick=async()=>{try{await paint(await window.music.checkUpdates());}catch(e){$('#updates-status').textContent=window.musicFeedback.message(e);}};
 $('#updates-releases').onclick=()=>window.music.openReleases().catch(e=>$('#updates-status').textContent=window.musicFeedback.message(e));
 $('#updates-install').onclick=async()=>{const b=$('#updates-install');b.disabled=true;try{await window.music.installUpdate();}catch(e){$('#updates-status').textContent=window.musicFeedback.message(e);b.disabled=false;}};
 (async()=>{try{if(!window.music.releaseInfo)return;info=await window.music.releaseInfo();let previous;try{previous=localStorage.getItem('musicbook.release-seen');}catch{return;}if(!previous&&!info.hasLibrary){seen();return;}if(previous!==info.installedVersion&&!document.querySelector('dialog[open]'))showNotes();}catch{}})();
})();
