(function(root){
 const normalize=value=>String(value||'').normalize('NFKD').replace(/\p{M}/gu,'').toLocaleLowerCase('en-US').replace(/[^\p{L}\p{N}]/gu,'');
 const duplicate=(albums,candidate)=>albums.find(a=>a.id!==candidate.id&&normalize(a.album)===normalize(candidate.album)&&normalize(a.artist)===normalize(candidate.artist));
 const api={normalize,duplicate};if(typeof module==='object'&&module.exports)module.exports=api;else root.musicAlbumIdentity=api;
})(typeof window==='object'?window:globalThis);
