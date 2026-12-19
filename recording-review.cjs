// Candidate generation only. No network, writes or playback decisions.
const clean=s=>String(s||'').normalize('NFKC').toLowerCase().trim().replace(/\s+/gu,' ')
const words=s=>clean(s).replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const primary=s=>words(clean(s).split(/\s+(?:feat\.?|ft\.?|featuring|with)\s+|, | & /u)[0])
const base=s=>words(clean(s).split(/\s*[([]|\s+[-–—]\s+|\s+(?:feat\.?|ft\.?|featuring)\s+/u)[0])||words(s)||clean(s)
function review(db,tracks){
 if(!Array.isArray(tracks)||tracks.length>500)throw Error('Invalid tracklist')
 const wanted=new Map()
 for(const t of tracks){
  if(!['title','artist','album'].every(k=>typeof t?.[k]==='string'&&t[k].length<=1000))throw Error('Invalid track')
  const key=base(t.title)
  if(key&&!wanted.has(key))wanted.set(key,[])
 }
 const sql="SELECT DISTINCT title,artist,album,uri FROM spotify_history WHERE uri LIKE 'spotify:track:%'"
 for(const row of db.prepare(sql).iterate()){
  if(!/^spotify:track:[a-zA-Z0-9]{22}$/.test(row.uri))continue
  wanted.get(base(row.title))?.push(row)
 }
 return tracks.map(t=>{
  const byId=new Map()
  for(const r of wanted.get(base(t.title))||[]){
   const sameArtist=words(r.artist)===words(t.artist)
   const sameAlbum=words(r.album)===words(t.album)
   if(!words(r.artist)||(!sameArtist&&!(sameAlbum&&primary(r.artist)===primary(t.artist))))continue
   const exact=['title','artist','album'].every(k=>clean(r[k])===clean(t[k]))
   const score=exact?10:Number(sameArtist)+2*Number(sameAlbum)+4*Number(words(t.title)===words(r.title))
   const id=r.uri.slice(14)
   if((byId.get(id)?.score??-1)<score)byId.set(id,{score,id,title:r.title,artist:r.artist,album:r.album})
  }
  return [...byId.values()].sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,12)
 })
}
module.exports=review
