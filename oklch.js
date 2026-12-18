// Canvas pixels and native color pickers use sRGB. Design decisions use OKLCH.
((root)=>{
 const linear=Float64Array.from({length:256},(_,i)=>{
  const x=i/255;
  return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
 });
 function fromRGB(red,green,blue){
  const r=linear[red],g=linear[green],b=linear[blue];
  const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b);
  const m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b);
  const s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
  const L=.2104542553*l+.793617785*m-.0040720468*s;
  const a=1.9779984951*l-2.428592205*m+.4505937099*s;
  const y=.0259040371*l+.7827717662*m-.808675766*s;
  const C=Math.hypot(a,y);
  return {L,C,H:C<.00001?0:(Math.atan2(y,a)*180/Math.PI+360)%360};
 }
 function css(hex){
  const [r,g,b,alpha=255]=hex.slice(1).match(/../g).map(x=>parseInt(x,16));
  const {L,C,H}=fromRGB(r,g,b);
  return 'oklch('+L.toFixed(6)+' '+C.toFixed(6)+' '+H.toFixed(2)+(alpha===255?'':' / '+(alpha/255).toFixed(5))+')';
 }
 // Keep the averaged hue within its bin, including reds across the 0° seam.
 function sample(data,topWeighted=false){
  const bins=new Map();
  let count=0,light=0;
  for(let i=0;i<data.length;i+=4){
   if(data[i+3]<128)continue;
   const {L,C,H}=fromRGB(data[i],data[i+1],data[i+2]);
   light+=L;count++;
   if(C<.045||L<.21||L>.975)continue;
   const center=Math.round(H/20)*20;
   const bin=bins.get(center%360)||{weight:0,h:0,c:0};
   const w=C*(topWeighted&&i<data.length*.28?4:1);
   bin.weight+=w;bin.h+=(H-center)*w;bin.c+=C*w;bins.set(center%360,bin);
  }
  const colors=Array.from(bins,([h,b])=>({H:(h+b.h/b.weight+360)%360,C:b.c/b.weight,weight:b.weight})).sort((a,b)=>b.weight-a.weight);
  return {colors,light:light/(count||1),count};
 }
 let ctx;
 function toHex(color){
  if(!ctx){
   const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
   ctx=canvas.getContext('2d',{willReadFrequently:true});
  }
  ctx.clearRect(0,0,1,1);ctx.fillStyle=color;ctx.fillRect(0,0,1,1);
  return '#'+Array.from(ctx.getImageData(0,0,1,1).data.slice(0,3),x=>x.toString(16).padStart(2,'0')).join('');
 }
 const api={fromRGB,css,sample,toHex};
 if(typeof module!=='undefined')module.exports=api;
 else root.sonicColor=api;
})(globalThis);
