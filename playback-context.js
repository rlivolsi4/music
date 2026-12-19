// Playback can become idle without the listening session disappearing.
(function(root){
 const norm=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
 const albumName=s=>norm(String(s||'').replace(/\s*[([][^)\]]*(?:deluxe|remaster|anniversary|expanded|edition)[^)\]]*[)\]]/gi,''));
 const artistName=s=>norm(String(s||'').replace(/^the\s+/i,''));
 function sameArtist(a,b){if(!a||!b)return false;if(artistName(a)===artistName(b))return true;const primary=s=>artistName(String(s).split(/\s+(?:and|feat\.?|featuring|with)\s+|\s*[&,]\s*/i)[0]);return !!primary(a)&&primary(a)===primary(b);}
 const names=new WeakMap();
 function normalizedAlbum(record){
  const cached=names.get(record);
  if(cached&&cached.raw===record.album)return cached.name;
  const name=albumName(record.album);
  names.set(record,{raw:record.album,name});return name;
 }
 function sameAlbum(album,item){if(!album||!item||typeof album!=='object'||typeof item!=='object')return false;const name=normalizedAlbum(album);if(!name||name!==normalizedAlbum(item))return false;return sameArtist(album.artist,item.artist)||(item.artists||[]).some(a=>sameArtist(album.artist,a));}
 function findAlbum(albums,item){if(!item)return null;const matches=albums.filter(a=>sameAlbum(a,item));if(matches.length===1)return matches[0];if(matches.length>1){const exact=matches.filter(a=>norm(a.album)===norm(item.album)&&norm(a.artist)===norm(item.artist));if(exact.length===1)return exact[0];const tracks=matches.filter(a=>trackIndex(a.tracks||[],item)>=0);return tracks.length===1?tracks[0]:null;}if(!item.album){const tracks=albums.filter(a=>sameArtist(a.artist,item.artist)&&trackIndex(a.tracks||[],item)>=0);if(tracks.length===1)return tracks[0];}return null;}
 function trackIndex(tracks,item){if(!item)return -1;const clean=t=>norm(String(t||'').replace(/\s*[([]feat(?:uring)?\.?[^)\]]*[)\]]/gi,''));const title=norm(item.title),short=clean(item.title);return tracks.findIndex(t=>norm(t.title)===title||clean(t.title)===short);}
 function merge(previous,incoming,now=Date.now()){
  if(!incoming.connected)return {...incoming,item:null,playing:false,receivedAt:now,lastKnown:false};
  if(incoming.item)return {...incoming,receivedAt:Number.isFinite(incoming.sampledAt)?Math.min(now,incoming.sampledAt):now,lastKnown:false};
  if(previous?.item&&!incoming.unsupported){const duration=previous.item.duration||0;const progress=Math.min(duration,(previous.progress||0)+(previous.playing?Math.max(0,now-(previous.receivedAt||now)):0));return {...incoming,item:previous.item,device:incoming.device||previous.device,progress,playing:false,receivedAt:now,lastKnown:true};}
  return {...incoming,receivedAt:now};
 }
 function snapshot(state){const t=state?.item;if(!t||typeof t.title!=='string'||typeof t.artist!=='string'||typeof t.album!=='string'||t.title.length+t.artist.length+t.album.length>1800||!Number.isFinite(t.duration)||t.duration<0||t.duration>86400000)return null;return {item:{title:t.title,artist:t.artist,artists:Array.isArray(t.artists)?t.artists.filter(a=>typeof a==='string').slice(0,20):[],album:t.album,uri:typeof t.uri==='string'?t.uri:'',duration:t.duration,cover:/^https:\/\/i\.scdn\.co\//.test(t.cover||'')?t.cover:''},progress:Math.max(0,Math.min(t.duration,Number(state.progress)||0)),playing:false,lastKnown:true};}
 // Transport must not control a similarly named release or stale player.
 function activeSpotifyAlbum(target,state){
  const item=state?.item
  if(target?.type!=='album'||!target.album||!target.artist||state?.lastKnown||
     !item?.uri?.startsWith('mac:com.spotify.client:'))return false
  const key=v=>String(v||'').normalize('NFC').trim().toLowerCase().replace(/\s+/g,' ')
  return key(target.album)===key(item.album)&&key(target.artist)===key(item.artist)
 }
 const api={activeSpotifyAlbum,norm,sameAlbum,sameArtist,findAlbum,trackIndex,merge,snapshot};if(typeof module==='object'&&module.exports)module.exports=api;else root.musicPlaybackContext=api;
})(typeof window==='undefined'?globalThis:window);
