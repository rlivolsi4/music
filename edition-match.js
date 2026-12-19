// Search can be forgiving. Automatic selection requires a single specific edition.
const editionMatch=(()=>{
 const key=s=>String(s??'').normalize('NFC').trim().toLowerCase().replace(/\s+/gu,' ').replace(/[‘’]/g,"'")
 const same=(a,b)=>!!key(a)&&key(a)===key(b)
 function bestMatch(results,album,artist,year){
  const matches=results.filter(r=>same(r.album,album)&&same(r.artist,artist)&&
   (!key(year)||same(r.year,year)))
  if(matches.length!==1)return null
  const r=matches[0]
  return r.edition!=='Clean'&&r.id&&!String(r.id).startsWith('mb:')&&r.kind==='Album'?r:null
 }
 function confirms(candidate,data){
  return String(candidate.id)===String(data.id)&&same(candidate.album,data.album)&&same(candidate.artist,data.artist)&&
   (!candidate.year||same(candidate.year,data.year))&&!!data.tracks?.length&&
   (!candidate.count||Number(candidate.count)===data.tracks.length)
 }
 function compatible(saved,data){
  if(saved.catalogAlbumId&&String(saved.catalogAlbumId)!==String(data.id))return false
  if(!saved.tracks?.length)return true
  return saved.tracks.length===data.tracks.length&&saved.tracks.every((t,i)=>{
   const next=data.tracks[i]
   const sameId=['catalogId','mbid'].some(k=>t[k]&&String(t[k])===String(next[k]))
   return (sameId||same(t.title,next.title))&&(!t.artist||!next.artist||same(t.artist,next.artist))&&
    ['disc','number','catalogId','mbid'].every(k=>!t[k]||String(t[k])===String(next[k]))
  })
 }
 return {key,bestMatch,confirms,compatible}
})()
if(typeof module!=='undefined')module.exports=editionMatch
