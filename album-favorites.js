(function(root){
const normalizeSong=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
function songKey(s){const n=normalizeSong(String(s||'').replace(/\s*\([^)]*remaster[^)]*\)/gi,'').replace(/\s*[-–]\s*(?:\d{4}\s*)?remaster.*$/i,''));return ({viena:'vienna',monagedaydream:'moonagedaydream'})[n]||n;}
// Preserve existing keys while giving symbol-only titles a distinct, nonempty key.
function favoriteKey(title){return songKey(title)||('title:'+String(title||'').normalize('NFC').trim());}
function titles(album,songs=[]){
 if(!album)return [];
 const overrides=album.albumFavoriteOverrides||{},legacy=normalizeSong(album.favorite||'');
 const saved=new Set(songs.filter(s=>s.albumId===album.id&&s.tier==='favorite').map(s=>favoriteKey(s.title)));
 return (album.tracks||[]).filter(track=>{
  const key=favoriteKey(track.title);
  return Object.hasOwn(overrides,key)?overrides[key]:(key.length>2&&legacy.includes(key))||saved.has(key);
 }).map(t=>t.title);
}
const api={normalizeSong,songKey,favoriteKey,titles};if(typeof module==='object'&&module.exports)module.exports=api;else root.albumFavorites=api;
})(globalThis);
