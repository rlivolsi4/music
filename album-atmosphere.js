// Extract a restrained palette locally. Covers never leave the device.
(()=>{
 function hsl(r,g,b){r/=255;g/=255;b/=255;const hi=Math.max(r,g,b),lo=Math.min(r,g,b),d=hi-lo,l=(hi+lo)/2;let h=0,s=0;if(d){s=d/(1-Math.abs(2*l-1));h=(hi===r?(g-b)/d+(g<b?6:0):hi===g?(b-r)/d+2:(r-g)/d+4)*60;}return [h,s*100,l*100];}
 function palette(pixels){const buckets=new Map();let light=0,count=0,dark=0;
  for(let i=0;i<pixels.length;i+=4){if(pixels[i+3]<128)continue;const [h,s,l]=hsl(pixels[i],pixels[i+1],pixels[i+2]);light+=l;count++;if(l<18)dark++;if(s<30||l<18||l>91)continue;const key=Math.floor(h/24),b=buckets.get(key)||{weight:0,h:0,s:0};const w=(s/100)**1.5*(1-Math.abs(l-48)/65);b.weight+=w;b.h+=h*w;b.s+=s*w;buckets.set(key,b);}
  const colors=[...buckets.values()].sort((a,b)=>b.weight-a.weight).map(b=>({h:b.h/b.weight,s:Math.min(65,b.s/b.weight)}));
  const first=colors[0]||{h:light/Math.max(1,count)>65?35:150,s:12};const selected=[first];while(selected.length<3){const remaining=colors.filter(c=>!selected.includes(c));remaining.sort((a,b)=>{const distance=c=>Math.min(...selected.map(x=>Math.min(Math.abs(x.h-c.h),360-Math.abs(x.h-c.h))));return distance(b)-distance(a);});const next=remaining[0];if(!next||selected.some(x=>Math.min(Math.abs(x.h-next.h),360-Math.abs(x.h-next.h))<=42))break;selected.push(next);}
  while(selected.length<3)selected.push({...first,s:first.s*.65});return {colors:selected,neutral:!colors.length,dark:dark/Math.max(1,count)>.6};
 }
 if(typeof module!=='undefined')module.exports={palette,hsl};
 if(typeof window==='undefined')return;
 const cache=new Map();let request=0,lastSource=null;
 const properties=['--album-base','--album-wash-a','--album-wash-b','--album-wash-c','--album-accent','--album-rule','--album-cover','--album-expanded-base','--album-expanded-wash-a','--album-expanded-wash-b','--album-expanded-wash-c'];
 window.setAlbumAtmosphere=function(source){if(source===lastSource)return;lastSource=source;const ticket=++request,editor=document.querySelector('#editor');editor.classList.remove('album-atmosphere');properties.forEach(p=>editor.style.removeProperty(p));
  if(!/^data:image\/(jpeg|png|webp);base64,/.test(source||''))return;editor.style.setProperty('--album-cover','url('+JSON.stringify(source)+')');
  function apply(result){if(ticket!==request)return;const light=document.documentElement.dataset.theme==='porcelain',[a,b,c]=result.colors,sat=result.neutral?8:Math.min(a.s*.4,25);
   editor.style.setProperty('--album-base',`hsl(${!light&&result.dark?220:a.h} ${light?Math.min(sat,18):result.dark?8:sat}% ${light?96:result.dark?7:10}%)`);
   [a,b,c].forEach((color,i)=>editor.style.setProperty('--album-wash-'+['a','b','c'][i],`hsl(${color.h} ${light?color.s*.65:color.s}% ${light?75:37}% / ${light?.27:result.neutral?.11:result.dark?.25:.31})`));
   editor.style.setProperty('--album-accent',`hsl(${a.h} ${result.neutral?22:Math.min(52,a.s)}% ${light?32:77}%)`);editor.style.setProperty('--album-rule',`hsl(${a.h} 32% ${light?30:73}% / .18)`);
   editor.style.setProperty('--album-expanded-base',`hsl(${!light&&result.dark?220:a.h} ${light?Math.min(sat,18):result.dark?10:Math.min(sat,20)}% ${light?94:result.dark?6:9}%)`);
   [a,b,c].forEach((color,i)=>editor.style.setProperty('--album-expanded-wash-'+['a','b','c'][i],`hsl(${color.h} ${result.neutral?12:color.s}% ${light?76:result.dark?29:35}% / ${light?.36:result.neutral?.16:result.dark?.32:.43})`));editor.classList.add('album-atmosphere');}

  if(cache.has(source)){apply(cache.get(source));return;}const img=new Image();img.onload=()=>{if(ticket!==request)return;try{const canvas=document.createElement('canvas');canvas.width=48;canvas.height=48;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,48,48);const result=palette(ctx.getImageData(0,0,48,48).data);if(cache.size>=100)cache.delete(cache.keys().next().value);cache.set(source,result);apply(result);}catch{}};img.src=source;
 };
 document.addEventListener('musicbook-theme-change',()=>{const source=lastSource;lastSource=null;window.setAlbumAtmosphere(source);});
})();
