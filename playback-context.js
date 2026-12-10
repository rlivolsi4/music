// Playback can become idle without the listening session disappearing.
(function(root){
 const norm=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
 function sameAlbum(album,item){if(!album||!item||norm(album.album)!==norm(item.album))return false;const artists=item.artists?.length?item.artists:String(item.artist||'').split(/,\s*/);return norm(album.artist)===norm(item.artist)||artists.some(a=>norm(a)===norm(album.artist));}
 function trackIndex(tracks,item){if(!item)return -1;const clean=t=>norm(String(t||'').replace(/\s*[([]feat(?:uring)?\.?[^)\]]*[)\]]/gi,''));return tracks.findIndex(t=>norm(t.title)===norm(item.title)||clean(t.title)===clean(item.title));}
 function merge(previous,incoming,now=Date.now()){
  if(!incoming.connected)return {...incoming,item:null,playing:false,receivedAt:now,lastKnown:false};
  if(incoming.item)return {...incoming,receivedAt:now,lastKnown:false};
  if(previous?.item&&!incoming.unsupported){const duration=previous.item.duration||0;const progress=Math.min(duration,(previous.progress||0)+(previous.playing?Math.max(0,now-(previous.receivedAt||now)):0));return {...incoming,item:previous.item,device:incoming.device||previous.device,progress,playing:false,receivedAt:now,lastKnown:true};}
  return {...incoming,receivedAt:now};
 }
 function snapshot(state){const t=state?.item;if(!t||typeof t.title!=='string'||typeof t.artist!=='string'||typeof t.album!=='string'||t.title.length+t.artist.length+t.album.length>1800||!Number.isFinite(t.duration)||t.duration<0||t.duration>86400000)return null;return {item:{title:t.title,artist:t.artist,artists:Array.isArray(t.artists)?t.artists.filter(a=>typeof a==='string').slice(0,20):[],album:t.album,uri:typeof t.uri==='string'?t.uri:'',duration:t.duration,cover:/^https:\/\/i\.scdn\.co\//.test(t.cover||'')?t.cover:''},progress:Math.max(0,Math.min(t.duration,Number(state.progress)||0)),playing:false,lastKnown:true};}
 const api={norm,sameAlbum,trackIndex,merge,snapshot};if(typeof module==='object'&&module.exports)module.exports=api;else root.musicPlaybackContext=api;
})(typeof window==='undefined'?globalThis:window);
