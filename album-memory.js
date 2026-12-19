// Only accept explicit album destinations. A song ID or an album name alone cannot identify a release.
(function(root){
 const bundles={spotify:['com.spotify.client'],apple:['com.apple.Music','com.apple.iTunes'],amazon:['com.amazon.music']}
 const norm=s=>String(s||'').normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase()
 function active(service,target,state){
  const item=state?.item
  return !!(target?.type==='album'&&norm(target.album)&&norm(target.artist)&&!state?.lastKnown&&state?.connected!==false&&
   bundles[service]?.some(bundle=>item?.uri?.startsWith('mac:'+bundle+':'))&&
   norm(target.album)===norm(item.album)&&norm(target.artist)===norm(item.artist))
 }
 function canonical(service,raw){
  if(typeof raw!=='string'||raw.length>2000)return ''
  const id=raw.match(/^spotify:album:([a-zA-Z0-9]{22})$/)?.[1]
  if(service==='spotify'&&id)return 'https://open.spotify.com/album/'+id
  let url
  try{url=new URL(raw)}catch{return ''}
  if(url.username||url.password)return ''
  const path=url.pathname
  if(service==='spotify'&&url.origin==='https://open.spotify.com'&&/^\/(?:intl-[a-z]{2}\/)?album\/[a-zA-Z0-9]{22}\/?$/.test(path)||
     service==='apple'&&url.origin==='https://music.apple.com'&&/^\/(?:[a-z]{2}\/)?album\/[^/]+\/\d+\/?$/.test(path)||
     service==='amazon'&&url.origin==='https://music.amazon.com'&&/^\/albums\/[a-zA-Z0-9]+\/?$/.test(path))return url.origin+path.replace(/\/$/,'')
  return ''
 }
 function identity(service,a){
  return JSON.stringify([service,a.id,a.catalogAlbumId??null,norm(a.album),norm(a.artist)])
 }
 function observed(request,state,now){
  if(!request||now>request.until||!state?.playing||!active(request.service,request.target,state)||
    !state.item.hasContentId||state.item.uri===request.before)return ''
  try{return canonical(request.service,decodeURIComponent(state.item.uri.split(':').slice(2).join(':')))}catch{return ''}
 }
 // Explicitly linked Apple and Amazon songs sometimes include their parent album URL.
 function parents(links){
  const result=new Map()
  for(const [key,url] of Object.entries(links)){
   let fields
   try{fields=JSON.parse(key)}catch{continue}
   if(!Array.isArray(fields))continue
   const [service,type,,artist,album]=fields
   if(type!=='track'||!album||!artist||!['apple','amazon'].includes(service))continue
   const parent=canonical(service,url)
   if(!parent)continue
   const k=JSON.stringify([service,'album',album,artist,''])
   result.set(k,result.has(k)&&result.get(k)!==parent?'':parent)
  }
  return result
 }
 const api={active,canonical,identity,observed,parents}
 if(typeof module!=='undefined')module.exports=api
 else root.albumMemory=api
})(globalThis)
