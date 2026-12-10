// A small, silent remembrance on the bay. Original vector artwork, all local.
(()=>{
 
 window.isStarman=(title,artist)=>/^starman(?:\s*[-(\[].*)?$/i.test((title||'').trim())&&/david bowie/i.test(artist||'');
 window.isZiggyStardust=(title,artist)=>/\bziggy stardust\b/i.test(title||'')&&/david bowie/i.test(artist||'');
 window.runStarman=function(){
  if(window.musicSurprisesEnabled?.()!==true)return;
  const scene=window.musicEasterEggs.create('starman-bay');
  scene.innerHTML=`<div class="starman-tableau"><svg viewBox="0 0 440 265" fill="none" aria-hidden="true">
   <defs>
    <radialGradient id="starman-halo"><stop stop-color="var(--egg-cream)" stop-opacity=".75"/><stop offset=".24" stop-color="var(--egg-gold)" stop-opacity=".25"/><stop offset="1" stop-color="var(--egg-gold)" stop-opacity="0"/></radialGradient>
   </defs>
   <g class="starman-star-flight"><path class="starman-shooting-trail" d="M304 52 L355 31" stroke="var(--egg-gold)" stroke-width="1.5" stroke-linecap="round"/><g class="starman-star"><circle cx="304" cy="52" r="49" fill="url(#starman-halo)"/><path d="M304 34 Q306 49 321 52 Q306 54 304 70 Q302 55 287 52 Q302 50 304 34Z" fill="var(--egg-cream)"/><circle cx="304" cy="52" r="3.2" fill="var(--egg-cream)"/></g></g>
   <g class="starman-boat">
    <path d="M155 188 Q207 196 271 183 L260 202 Q213 216 171 203Z" fill="var(--egg-cream)"/>
    <path d="M158 189 Q216 195 270 184" stroke="var(--egg-cream)" stroke-width="2" stroke-linecap="round"/>
    <path d="M187 188 L191 161 232 161 244 188Z" fill="var(--egg-sage)"/>
    <path d="M187 160 L234 160 239 165 185 165Z" fill="var(--egg-cream)"/>
    <path d="M196 168 h13 v13 h-15Z M214 168 h14 l6 13 h-20Z" fill="var(--egg-ink)"/>
    <path d="M203 159 v-20 M201 142 h15" stroke="var(--egg-sage)" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M205 142 L216 143 211 149 205 147Z" fill="var(--egg-gold)"/>
    <path d="M248 190 l-8 15 7 -1 9 -16Z" fill="var(--egg-rust)"/>
    <path d="M168 187 v-9 h17 M246 185 v-9 h15 v8" stroke="var(--egg-sage)" stroke-width="1.3" stroke-linejoin="round"/>
    <circle cx="236" cy="193" r="3" stroke="var(--egg-ink)" stroke-width="1.3"/>
    <path d="M181 200 Q214 206 245 199" stroke="var(--egg-ink)" stroke-opacity=".55"/>
   </g>
  </svg><div class="starman-caption">starman</div></div>`;
  window.musicEasterEggs.show(scene);
 };
})();
