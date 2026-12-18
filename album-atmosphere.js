// Extract a restrained palette locally. Covers never leave the device.
(()=>{
 const color=typeof module==='undefined'?window.sonicColor:require('./oklch');
 function palette(pixels){
  const {colors,light}=color.sample(pixels);
  const first=colors[0]||{H:70,C:.025};
  const selected=[first];
  for(const c of colors){
   if(selected.length===3)break;
   if(selected.every(x=>Math.abs(x.H-c.H)>42&&Math.abs(x.H-c.H)<318))selected.push(c);
  }
  while(selected.length<3)selected.push({...first,C:first.C*.65});
  return {colors:selected,neutral:!colors.length,dark:light<.38};
 }
 if(typeof module!=='undefined')module.exports={palette};
 if(typeof window==='undefined')return;
 const cache=new Map();let request=0,lastSource=null;
 const properties=['--album-base','--album-wash-a','--album-wash-b','--album-wash-c','--album-accent','--album-rule','--album-cover','--album-expanded-base','--album-expanded-wash-a','--album-expanded-wash-b','--album-expanded-wash-c'];
 window.setAlbumAtmosphere=function(source){if(source===lastSource)return;lastSource=source;const ticket=++request,editor=document.querySelector('#editor');editor.classList.remove('album-atmosphere');properties.forEach(p=>editor.style.removeProperty(p));
  if(!/^data:image\/(jpeg|png|webp);base64,/.test(source||''))return;editor.style.setProperty('--album-cover','url('+JSON.stringify(source)+')');
  function apply(result){
   if(ticket!==request)return;
   const light=['porcelain','archival','rosewater'].includes(document.documentElement.dataset.theme);
   const [a]=result.colors;
   const set=(name,l,c,h,alpha=1)=>editor.style.setProperty('--album-'+name,'oklch('+l+'% '+c+' '+h+' / '+alpha+')');
   set('base',light?97:result.dark?17:21,.012,a.H);
   set('expanded-base',light?95:result.dark?16:20,.012,a.H);
   set('accent',light?40:84,Math.min(.1,a.C),a.H);
   set('rule',light?40:80,.05,a.H,.18);
   result.colors.forEach(({H,C},i)=>{
    const suffix='abc'[i];
    set('wash-'+suffix,light?80:47,Math.min(.14,C),H,light?.27:result.neutral?.11:result.dark?.25:.31);
    set('expanded-wash-'+suffix,light?81:result.dark?39:45,Math.min(.14,C),H,light?.36:result.neutral?.16:result.dark?.32:.43);
   });
   editor.classList.add('album-atmosphere');
  }
  if(cache.has(source)){apply(cache.get(source));return;}const img=new Image();img.onload=()=>{if(ticket!==request)return;try{const canvas=document.createElement('canvas');canvas.width=48;canvas.height=48;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,48,48);const result=palette(ctx.getImageData(0,0,48,48).data);if(cache.size>=100)cache.delete(cache.keys().next().value);cache.set(source,result);apply(result);}catch{}};img.src=source;
 };
 document.addEventListener('musicbook-theme-change',()=>{const source=lastSource;lastSource=null;window.setAlbumAtmosphere(source);});
})();
