// Resolve only inside the selected edition. Never infer a service ID from track order.
function albumDestination(service,album,target){
 const key=s=>String(s||'').normalize('NFC').trim().toLowerCase()
 if(!album||!album.id||album.id!==target.albumId||key(album.album)!==key(target.album))return ''
 if(target.type==='album'&&key(album.artist)!==key(target.artist))return ''
 if(service==='spotify')return target.type==='album'?album.spotifyUrl||'':''
 if(service!=='apple')return ''
 let url
 try{url=new URL(album.catalogUrl)}catch{return ''}
 const id=url.pathname.match(/^\/(?:[a-z]{2}\/)?album\/[^/]+\/(\d+)\/?$/)?.[1]
 if(url.origin!=='https://music.apple.com'||url.username||url.password||!id||
    (album.catalogAlbumId!=null&&String(album.catalogAlbumId)!==id))return ''
 url.search=''
 url.hash=''
 if(target.type==='album')return url.href
 if(target.type!=='track'||!Array.isArray(album.tracks)||!key(target.title))return ''
 const matches=album.tracks.filter(t=>key(t.title)===key(target.title)&&
   key(t.artist||album.artist)===key(target.artist)&&
   (target.catalogId==null||target.catalogId===t.catalogId))
 if(matches.length!==1)return ''
 const song=matches[0].catalogId
 if(!Number.isSafeInteger(song)||song<=0)return ''
 url.searchParams.set('i',String(song))
 return url.href
}
if(typeof module!=='undefined')module.exports=albumDestination
