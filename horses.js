// Three running horses, a private little tribute. No network or saved state.
(()=>{
 const ns='http://www.w3.org/2000/svg';
 const front=[[[145,91],[173,112],[191,119]],[[157,97],[173,120],[178,139]],[[149,104],[146,125],[139,144]],[[137,103],[122,119],[114,136]],[[130,94],[116,105],[126,119]],[[137,86],[151,92],[145,107]],[[151,86],[167,93],[181,99]],[[157,88],[179,101],[197,110]]];
 // Hind hooves recover forward while tucked, then sweep backward during the push-off.
 const back=[[[60,91],[41,108],[20,116]],[[64,88],[53,102],[36,112]],[[74,86],[85,98],[66,110]],[[85,88],[103,96],[108,116]],[[88,94],[104,112],[110,134]],[[82,98],[85,122],[78,142]],[[72,99],[60,123],[43,142]],[[67,94],[45,112],[22,124]]];
 function legPath(root,points){
  const pts=[root,...points];const widths=[8,6,3,2];
  const sides=[[],[]];
  pts.forEach(([x,y],i)=>{const prev=pts[Math.max(0,i-1)],next=pts[Math.min(pts.length-1,i+1)];const dx=next[0]-prev[0],dy=next[1]-prev[1],len=Math.hypot(dx,dy)||1;for(let side=0;side<2;side++){const n=side?1:-1;sides[side].push([x+n*dy/len*widths[i],y-n*dx/len*widths[i]]);}});
  const outline=[...sides[0],...sides[1].reverse()];
  const point=p=>p.map(n=>n.toFixed(1)).join(' '),mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
  return 'M'+point(mid(outline.at(-1),outline[0]))+outline.map((p,i)=>' Q'+point(p)+' '+point(mid(p,outline[(i+1)%outline.length]))).join('')+'Z';
 }
 function horse(index,reduced){
  const duration=[.62,.67,.65][index];
  function leg(kind,far){
   const frontLeg=kind==='front',frames=frontLeg?front:back,root=frontLeg?[139,73]:[64,73],offset=(far?2:0)+(frontLeg?0:1)+index;
   const paths=frames.map((_,i)=>legPath(root,frames[(i+offset)%8].map(([x,y])=>[x-(frontLeg?4:5),y])));paths.push(paths[0]);
   return `<path class="horse-articulated-limb ${far?'horse-far-limb':''}" d="${paths[0]}">${reduced?'':`<animate attributeName="d" values="${paths.join(';')}" dur="${duration}s" repeatCount="indefinite" calcMode="linear"/>`}</path>`;
  }

  const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 220 150');svg.setAttribute('aria-hidden','true');
  // Original filled silhouette, with a coordinated eight-pose joint cycle.
  svg.innerHTML=`<g class="horse-body" style="--gallop:${duration}s">
   ${leg('back',true)}${leg('front',true)}
   <path d="M61 53 C40 45 24 50 17 65 Q9 85 0 87 Q19 92 29 72 Q38 57 54 66Z"/>
   <path d="M47 63 C53 45 78 43 98 51 Q117 58 132 48 L147 24 156 12 158 3 164 12 171 6 170 20 Q180 26 188 35 L203 43 Q209 47 204 55 L191 59 170 48 Q164 53 162 65 L154 82 Q141 93 118 86 L83 83 Q60 89 49 79Z"/>
   <path d="M151 19 Q135 24 131 43 L118 50 138 48 143 39 147 45 153 31 159 31Z"/>
   ${leg('back',false)}${leg('front',false)}
  </g>`;
  return svg;
 }
 window.runWildHorses=function(){
  if(window.musicSurprisesEnabled?.()!==true)return;
  const scene=window.musicEasterEggs.create('wild-horses');
  const trail=document.createElement('div');trail.className='horse-trail';const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  for(let i=0;i<3;i++){const runner=document.createElement('div');runner.className='horse-runner horse-'+i;runner.append(horse(i,reduced));trail.append(runner);}
  const caption=document.createElement('div');caption.className='horse-whisper';caption.textContent='wild horses';scene.append(trail,caption);window.musicEasterEggs.show(scene);
 };
 window.isWildHorses=(title,artist)=>/^wild horses(?:\s*[-(].*)?$/i.test((title||'').trim())&&/rolling stones/i.test(artist||'');
})();
