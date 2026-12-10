// An original, silent handshake tableau. Kept entirely on this Mac.
(()=>{
 
 window.isWishYouWereHere=(title,artist)=>/^wish you were here(?:\s*[-(].*)?$/i.test((title||'').trim())&&/pink floyd/i.test(artist||'');
 window.runWishYouWereHere=function(){
  if(window.musicSurprisesEnabled?.()!==true)return;
  const scene=window.musicEasterEggs.create('wish-handshake');
  const embers=Array.from({length:22},(_,i)=>{const x=225+(i*17%53),y=85+(i*23%106);return `<circle class="wish-ember" cx="${x}" cy="${y}" r="${i%3===0?1.7:1}" style="--drift:${(i%2?-1:1)*(10+i%5*7)}px;--rise:${55+i%7*12}px;--delay:${1.8+i*.06}s"/>`;}).join('');
  scene.innerHTML=`<div class="wish-tableau"><svg viewBox="0 0 360 245" fill="none" aria-hidden="true">
   <defs><linearGradient id="wish-fire-color" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--egg-cream)"/><stop offset=".42" stop-color="var(--egg-amber)"/><stop offset="1" stop-color="var(--egg-rust)" stop-opacity=".3"/></linearGradient><linearGradient id="wish-figure-color" x1="0" y1="0" x2="1" y2="1"><stop stop-color="var(--egg-cream)"/><stop offset="1" stop-color="var(--egg-sage)"/></linearGradient></defs>
   <ellipse class="wish-ground" cx="180" cy="217" rx="120" ry="3" fill="var(--egg-gold)" opacity=".12"/>
   <g class="wish-left" fill="url(#wish-figure-color)">
    <path d="M102 57 C94 54 93 41 97 35 Q104 26 114 32 Q122 36 119 46 L115 55 115 66 103 67Z"/>
    <path d="M102 63 L116 61 128 74 134 102 157 114 179 111 184 118 158 124 Q151 125 146 121 L123 110 121 139 94 140 91 103 86 128 91 149 84 154 77 129 83 84 Q86 68 102 63Z"/>
    <path d="M95 136 L121 136 119 174 129 210 143 214 143 219 122 220 112 185 106 158 105 184 99 213 105 216 104 221 84 221 88 210 91 177Z"/>
    <path d="M102 68 L109 87 116 65" stroke="var(--egg-ink)" stroke-width="2"/><path d="M109 86 L108 115 M96 136 L119 136" stroke="var(--egg-ink)" stroke-width="1.1"/>
   </g>
   <g class="wish-right" fill="url(#wish-figure-color)">
    <path d="M249 57 C258 54 260 41 255 35 Q249 27 239 32 Q231 36 234 46 L238 55 238 66 250 67Z"/>
    <path d="M250 63 L237 61 224 75 216 101 198 112 180 111 175 117 199 123 Q204 124 208 120 L229 110 231 139 258 140 261 102 268 128 261 148 268 152 278 130 270 84 Q267 68 250 63Z"/>
    <path d="M232 136 L258 136 261 177 266 211 274 217 274 221 254 221 249 182 244 158 240 184 234 214 240 217 239 221 219 221 223 211 228 174Z"/>
    <path d="M249 68 L243 87 236 65" stroke="var(--egg-ink)" stroke-width="2"/><path d="M243 86 L244 115 M232 136 L257 136" stroke="var(--egg-ink)" stroke-width="1.1"/>
   </g>
   <g class="wish-fire" fill="url(#wish-fire-color)">
    <path class="wish-flame flame-a" d="M229 213 Q208 184 223 160 Q211 143 226 119 Q223 101 237 82 Q232 109 246 119 Q259 102 254 82 Q281 114 263 142 Q281 165 264 184 Q268 204 254 217Z"/>
    <path class="wish-flame flame-b" d="M241 207 Q227 187 239 167 Q224 146 241 127 Q239 108 250 96 Q245 120 260 134 Q274 151 258 169 Q268 192 255 211Z"/>
    <path class="wish-flame flame-c" d="M229 213 Q217 194 229 179 Q222 162 231 147 Q230 169 243 178 Q255 196 246 216Z"/>
   </g>
   <g fill="var(--egg-gold)">${embers}</g>
  </svg><div class="wish-caption">wish you were here</div></div>`;
  window.musicEasterEggs.show(scene);
 };
})();
