// Hand-picked listening-room palettes. Album and artist must both match.
(function(root){
 const norm=value=>String(value||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
 const albumName=value=>String(value||'').replace(/\s*[([][^)\]]*(?:deluxe|remaster|anniversary|expanded|edition)[^)\]]*[)\]]\s*$/i,'').replace(/\s*[-–—]\s*(?:\d{4}\s+)?(?:deluxe|remaster|expanded|anniversary).*$/i,'');
 const entries=[
  ['Pet Sounds',['The Beach Boys','Beach Boys'],'Hybrid','#111410','#29231d','#f4c697'],
  ['Purple Rain',['Prince','Prince and The Revolution','Prince & The Revolution'],'Purple velvet','#170e28','#28183e','#d6a7ff'],
  ['Demon Days',['Gorillaz'],'After dark','#111b19','#1c2c26','#c9d69a'],
  ['Parachutes',['Coldplay'],'Amber globe','#21170d','#332515','#edc37b'],
  ['Punisher',['Phoebe Bridgers'],'Red under the stars','#0d1826','#17273a','#efa1a4'],
  ['Submarine',['The Marías','The Marias'],'Deep water','#0a1927','#122d42','#9bcae7'],
  ['Discovery',['Daft Punk'],'Chrome after midnight','#151527','#23243e','#c9b5f5'],
  ['The Divine Feminine',['Mac Miller'],'Rose room','#261820','#3b2632','#edb4c6'],
  ['Swimming',['Mac Miller'],'Dusk blue','#121e2a','#213145','#dcb2b7'],
  ['Circles',['Mac Miller'],'Warm graphite','#1d1b18','#302d27','#d7c5a3'],
  ['Macadelic',['Mac Miller'],'Silver haze','#181920','#292b35','#c9c9e2'],
  ['Currents',['Tame Impala'],'Violet current','#201329','#34213e','#e5b0d3'],
  ['Blonde',['Frank Ocean'],'Quiet green','#171e19','#28332a','#c4d4a4'],
  ['In Rainbows',['Radiohead'],'Ember room','#261511','#3d231b','#f1be8f'],
  ['The Dark Side of the Moon',['Pink Floyd'],'Prism in the dark','#11151b','#202630','#c1b7f0'],
  ['Wish You Were Here',['Pink Floyd'],'Burnished blue','#14212c','#233544','#e7c497'],
  ['Abbey Road',['The Beatles'],'Crossing green','#14231c','#22372b','#cee0af'],
  ['Sticky Fingers',['The Rolling Stones','Rolling Stones'],'Denim and cream','#151e25','#26323d','#dfc59c'],
  ['The New Abnormal',['The Strokes'],'Painted blue','#13212b','#243541','#edbf9c'],
  ['IGOR',['Tyler, The Creator','Tyler the Creator'],'Dusty pink','#281921','#3c2933','#f1b6cb']
 ];
 const palettes=entries.map(([album,artists,name,bg,panel,accent])=>({album,artists,name,colors:{bg,panel,raised:panel,input:panel,text:'#f6f2ef',muted:'#cec5c1',dim:'#bdb2ad',accent,ink:bg,rule:accent+'38',selected:accent+'20',primary:accent,soft:panel,edge:accent+'38'}}));
 function find(album,artist){const title=norm(albumName(album)),who=norm(artist);if(!title||!who)return null;return palettes.find(p=>norm(p.album)===title&&p.artists.some(a=>norm(a)===who))||null;}
 const api={find,palettes};if(typeof module==='object'&&module.exports)module.exports=api;else root.sonicallyAlbumPalettes=api;
})(globalThis);

// Shared by the automatic room and Studio's editable light map.
if(typeof window!=='undefined')window.roomLights=v=>['A','B','C'].map(id=>{
 const color=f=>v[id+'color']+Math.round(255*v[id+'power']*f/100).toString(16).padStart(2,'0');
 const stops=id==='C'?color(1)+',transparent':color(1)+','+color(.52)+' 39%,'+color(.13)+' 70%,transparent 98%';
 return 'radial-gradient(ellipse '+v[id+'spread']+'% '+v[id+'stretch']+'% at '+v[id+'x']+'% '+v[id+'y']+'%,'+stops+')';
}).join(',');
