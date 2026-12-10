(function(root){
const normalizeSong=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
function songKey(s){const n=normalizeSong(String(s||'').replace(/\s*\([^)]*remaster[^)]*\)/gi,'').replace(/\s*[-–]\s*(?:\d{4}\s*)?remaster.*$/i,''));return ({viena:'vienna',monagedaydream:'moonagedaydream'})[n]||n;}
function titles(album,songs=[]){const overrides=album.albumFavoriteOverrides||{},legacy=normalizeSong(album.favorite||'');return (album.tracks||[]).filter(track=>{const key=songKey(track.title);return Object.hasOwn(overrides,key)?overrides[key]:(key.length>2&&legacy.includes(key))||songs.some(s=>s.albumId===album.id&&s.tier==='favorite'&&songKey(s.title)===key);}).map(t=>t.title);}
const api={normalizeSong,songKey,titles};if(typeof module==='object'&&module.exports)module.exports=api;else root.albumFavorites=api;
})(globalThis);
