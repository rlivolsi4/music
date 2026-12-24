const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const cache=new Map();const last={apple:0,mb:0};
const normalize=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/^the\s+/,'').replace(/\s*\([^)]*remaster[^)]*\)/g,'').replace(/\s*[-–]\s*(?:\d{4}\s*)?remaster.*$/,'').replace(/[^a-z0-9]/g,'');
const artistMatches=(a,b)=>normalize(a)===normalize(b)||normalize(String(a).split(/\s+(?:and|with|feat\.?|featuring)\s+|\s*[&,]\s*/i)[0])===normalize(String(b).split(/\s+(?:and|with|feat\.?|featuring)\s+|\s*[&,]\s*/i)[0]);
const {bestMatch,confirms,compatible}=require('./edition-match.js');
const flights=new Map();
async function json(url,service){const key=String(url);if(cache.has(key))return cache.get(key);if(flights.has(key))return flights.get(key);const deadline=Date.now()+11500;const run=(async()=>{for(let attempt=0;attempt<2;attempt++){const wait=Math.max(0,(service==='mb'?1200:3100)-(Date.now()-last[service]));if(wait>6500||Date.now()+wait>=deadline)throw Error('Catalog is busy. Try this search again in a moment.');last[service]=Date.now()+wait;await sleep(wait);let r;try{r=await fetch(url,{headers:{'User-Agent':'Sonically/1.3.0 (https://github.com/rlivolsi4/music)'},signal:AbortSignal.timeout(Math.max(1,Math.min(6500,deadline-Date.now())))});}catch(error){if(service==='mb'&&attempt===0&&error.name==='TimeoutError'&&Date.now()+1200<deadline)continue;throw error;}if((r.status===503||r.status===502)&&attempt===0){if(service==='mb')await sleep(1600);continue};if(!r.ok)throw Error('Catalog request failed ('+r.status+'). Try again later.');const data=await r.json();if(cache.size>=100)cache.delete(cache.keys().next().value);cache.set(key,data);return data;}})();flights.set(key,run);try{return await run;}finally{flights.delete(key);}}
async function apple(endpoint,params){const url=new URL('https://itunes.apple.com/'+endpoint);for(const[k,v]of Object.entries(params))url.searchParams.set(k,v);return (await json(url,'apple')).results||[];}
async function mb(endpoint,params={}){const url=new URL('https://musicbrainz.org/ws/2/'+endpoint);url.searchParams.set('fmt','json');for(const[k,v]of Object.entries(params))url.searchParams.set(k,v);return json(url,'mb');}
const artistName=x=>(x['artist-credit']||[]).map(a=>typeof a==='string'?a:(a.name||a.artist?.name||'')+(a.joinphrase||'')).join('');
const quote=s=>String(s).replace(/[\\"]/g,' ').slice(0,150);
async function editions(group){
 const id=String(group).slice(3)
 if(!/^mb:[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(group))throw Error('Invalid release group.')
 const page=await mb('release',{'release-group':id,inc:'media+artist-credits',limit:'100'})
 return (page.releases||[]).flatMap(r=>{
  const media=r.media||[]
  const count=media.reduce((sum,m)=>sum+(m['track-count']||0),0)
  if(!count||r.status!=='Official')return []
  const format=[...new Set(media.map(m=>m.format).filter(Boolean))].join(' + ')
  return [{id:'mbr:'+r.id,album:r.title,artist:artistName(r),year:r.date?.slice(0,4),count,
   edition:[r.country,format,r.disambiguation,r.barcode].filter(Boolean).join(' · '),source:'MusicBrainz'}]
 })
}
async function storeAlbums(term,limit='50'){
 const rows=await apple('search',{term:term.slice(0,250),entity:'album',media:'music',limit,country:'US',explicit:'Yes'})
 return rows.map(x=>({id:x.collectionId,album:x.collectionName,artist:x.artistName,year:(x.releaseDate||'').slice(0,4),count:x.trackCount,edition:({explicit:'Explicit',cleaned:'Clean'})[x.collectionExplicitness],kind:/ - (Single|EP)$/i.test(x.collectionName)?'Single':'Album',source:'Apple'}))
}

// Suggestions can use alternate credits. Only edition-match.js can approve automatic imports.
function creditHint(group,artist){
 const key=normalize(artist)
 if(!key)return false
 return (group['artist-credit']||[]).some(c=>{
  const a=c.artist
  if(!a)return false
  const names=[c.name,a.name,...(a.aliases||[]).map(x=>x.name)]
  if(names.some(name=>normalize(name)===key))return true
  const words=(a.disambiguation||'').toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]
  return key.length>=4&&words.some((_,i)=>[1,2,3,4].some(n=>normalize(words.slice(i,i+n).join(' '))===key))
 })
}
async function groups(query,artist){
 const data=await mb('release-group/',{query,limit:'12'})
 return (data['release-groups']||[]).map(x=>({id:'mb:'+x.id,album:x.title,artist:artistName(x),year:(x['first-release-date']||'').slice(0,4),edition:'View editions →',kind:x['primary-type']||'',source:'MusicBrainz',related:creditHint(x,artist)}))
}
function near(a,b){
 if(Math.min(a.length,b.length)<5||Math.abs(a.length-b.length)>1)return false
 let i=0
 while(i<a.length&&a[i]===b[i])i++
 if(a.length!==b.length)return a.slice(i+Number(a.length>b.length))===b.slice(i+Number(b.length>a.length))
 return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2))
}
async function search(query){
 if(query?.group)return editions(query.group)
 const album=String(query?.album||'').trim(),artist=String(query?.artist||'').trim()
 const term=typeof query==='string'?query:[album,artist].filter(Boolean).join(' ')
 if(!term.trim())throw Error('Enter an album title.')
 const title=normalize(album),credit=normalize(artist)
 const found=new Map()
 let successes=0,failure
 // Keep partial results inside the editor's 15-second deadline.
 const until=Date.now()+13500
 async function collect(load){
  const remaining=until-Date.now()
  if(remaining<=0)return
  let timer
  try{
   const rows=await Promise.race([load(),new Promise((_,reject)=>{
    timer=setTimeout(()=>reject(Error('Catalog lookup timed out.')),remaining)
   })])
   for(const r of rows)found.set(String(r.id),r)
   successes++
  }catch(e){failure=e}finally{clearTimeout(timer)}
 }
 const rows=()=>Array.from(found.values())
 const match=r=>normalize(r.album)===title&&(!credit||normalize(r.artist)===credit||r.related)
 await collect(()=>storeAlbums(term))
 if(!album||!bestMatch(rows(),album,artist,'')){
  const exact='releasegroup:"'+quote(album)+'"'
  // Avoid making the artist a mandatory constraint on the title search.
  await collect(()=>groups(album?exact:quote(term),artist))
  if(album&&!rows().some(match)){
   const tokens=album.match(/[\p{L}\p{N}]+/gu)||[]
   const words=tokens.slice(0,12)
   const byArtist=artist?exact+' AND artist:"'+quote(artist)+'"':null
   const typo=words.some(t=>t.length>=5)?words.map(t=>'releasegroup:'+(t.length>=5?t.toLowerCase()+'~1':'"'+t+'"')).join(' AND '):null
   const extra=rows().some(r=>normalize(r.album)===title)?byArtist:typo||byArtist
   const more=[]
   if(extra&&extra!==exact)more.push(collect(()=>groups(extra,artist)))
   if(artist&&!rows().some(r=>normalize(r.album)===title))more.push(collect(()=>storeAlbums(album)))
   await Promise.all(more)
   if(artist&&!rows().some(r=>match(r)||near(title,normalize(r.album)))){
    await collect(()=>storeAlbums(artist,'100').then(list=>list.filter(r=>normalize(r.artist)===credit)))
   }
  }
 }
 if(!successes||(!found.size&&failure))throw failure
 const wanted=new Set(album.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)||[])
 function rank(r){
  const name=normalize(r.album),who=normalize(r.artist)
  const words=new Set(r.album.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)||[])
  const overlap=[...words].filter(w=>wanted.has(w)).length
  return (title&&name===title?100:near(title,name)?60:title.length>=4&&name.includes(title)?35:Math.min(25,overlap*5))+
   (credit&&who===credit?18:r.related?16:credit&&artistMatches(r.artist,artist)?12:near(who,credit)?8:0)+
   (r.kind==='Album'?6:0)
 }
 const sorted=rows().map(r=>[r,rank(r)]).sort((a,b)=>b[1]-a[1]).map(([r])=>r)
 if(failure&&sorted.length&&!sorted.some(match))sorted[0].partial=true
 return sorted
}

async function imageData(url,archive=false){const deadline=Date.now()+4000;let current=new URL(url);for(let hop=0;hop<6;hop++){const allowed=current.protocol==='https:'&&(archive?/(^|\.)(coverartarchive\.org|archive\.org)$/.test(current.hostname):/(^|\.)mzstatic\.com$/.test(current.hostname));if(!allowed)throw Error('Unsupported cover source.');const r=await fetch(current,{signal:AbortSignal.timeout(Math.max(1,deadline-Date.now())),redirect:'manual'});if([301,302,303,307,308].includes(r.status)){current=new URL(r.headers.get('location'),current);if(current.protocol==='http:')current.protocol='https:';continue;}if(!r.ok)throw Error('Cover unavailable.');const type=(r.headers.get('content-type')||'').split(';')[0];if(!['image/jpeg','image/png','image/webp'].includes(type))throw Error('Unsupported image format.');let size=0;const chunks=[];for await(const chunk of r.body){size+=chunk.length;if(size>6*1024*1024)throw Error('Cover too large.');chunks.push(Buffer.from(chunk));}return 'data:'+type+';base64,'+Buffer.concat(chunks).toString('base64');}throw Error('Too many cover redirects.');}
const detailsCache=new Map();
async function details(id){if(detailsCache.has(String(id)))return detailsCache.get(String(id));let data;
if(String(id).startsWith('mb:')||String(id).startsWith('mbr:')){
const specific=String(id).startsWith('mbr:');let release;let groupId=specific?'':String(id).slice(3);if(specific){const releaseId=String(id).slice(4);if(!/^[0-9a-f-]{36}$/.test(releaseId))throw Error('Invalid release ID.');release=await mb('release/'+releaseId,{inc:'recordings+artist-credits+release-groups'});groupId=release['release-group'].id;}
if(!/^[0-9a-f-]{36}$/.test(groupId))throw Error('Invalid album ID.');
if(!specific){const releases=(await mb('release',{ 'release-group':groupId,inc:'media','limit':'100'})).releases||[];
const candidates=releases.filter(r=>r.status==='Official'&&(r.media||[]).some(m=>m['track-count']>0));if(!candidates.length)throw Error('No official tracklist found.');
candidates.sort((a,b)=>{const weight=r=>(r.media?.length===1?20:0)+(r.country==='US'?6:r.country==='GB'?5:0)+(r.media?.[0]?.format==='Digital Media'?4:0)-(/deluxe|anniversary|bonus|live/i.test(r.disambiguation||'')?20:0);return weight(b)-weight(a)||String(a.date||'9999').localeCompare(String(b.date||'9999'));});
release=await mb('release/'+candidates[0].id,{inc:'recordings+artist-credits+release-groups'});}
const tracks=(release.media||[]).flatMap((m,disc)=>(m.tracks||[]).map((t,i)=>({title:t.title||t.recording?.title,artist:artistName(t)||artistName(t.recording||{})||artistName(release),disc:disc+1,number:i+1,duration:t.length||t.recording?.length||null,mbid:t.recording?.id})));
let coverData='',coverError='';try{coverData=await imageData(specific?'https://coverartarchive.org/release/'+release.id+'/front-500':'https://coverartarchive.org/release-group/'+groupId+'/front-500',true);}catch(e){coverError='Tracks found; cover unavailable. You can retry or upload one.';}
data={id,album:release.title,artist:artistName(release),year:(specific?release.date||'':release['release-group']?.['first-release-date']||release.date||'').slice(0,4),genre:'',catalogUrl:'https://musicbrainz.org/release/'+release.id,source:'MusicBrainz',tracks,coverData,coverError};
}else{
if(!Number.isSafeInteger(Number(id))||Number(id)<=0)throw Error('Choose an album edition.');const results=await apple('lookup',{id:String(id),entity:'song',limit:'200',country:'US'});const album=results.find(x=>x.wrapperType==='collection');if(!album)throw Error('Album unavailable.');
const tracks=results.filter(x=>x.wrapperType==='track'&&x.kind==='song').sort((a,b)=>(a.discNumber-b.discNumber)||(a.trackNumber-b.trackNumber)).map(x=>({title:x.trackName,artist:x.artistName,disc:x.discNumber,number:x.trackNumber,duration:x.trackTimeMillis,catalogId:x.trackId}));let coverData='',coverError='';try{if(album.artworkUrl100)coverData=await imageData(album.artworkUrl100.replace(/100x100(bb)?/,'600x600$1'));}catch(e){coverError='Tracks found; cover unavailable. You can retry or upload one.';}
data={id:album.collectionId,album:album.collectionName,artist:album.artistName,year:(album.releaseDate||'').slice(0,4),genre:album.primaryGenreName||'',catalogUrl:album.collectionViewUrl||'',source:'Apple',tracks,coverData,coverError};
}
data.genre=require('./genres.js').normalize(data.genre);if(!data.tracks.length)throw Error('No tracks available for that edition.');if(detailsCache.size>=40)detailsCache.delete(detailsCache.keys().next().value);if(data.coverData)detailsCache.set(String(id),data);return data;}
module.exports={search,details,bestMatch,normalize,confirms,compatible};

// Keep the cabinet edition intact. Resolve playback separately within its release group.
const albumMemory=require('./album-memory.js')
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i
const exact=v=>String(v||'').normalize('NFC').toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim()
const folded=v=>exact(v).normalize('NFKD').replace(/\p{M}/gu,'').replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu,'')
const artistKey=v=>folded(exact(v).replace(/^the\s+/,''))
const baseTitle=v=>String(v).replace(/\s*[(\[](?:(?:\d{4} )?remaster(?:ed)?(?: \d{4})?|deluxe(?: edition)?)[)\]]$/i,'').trim()
const sameCredit=(r,t)=>!!artistKey(t.artist)&&artistKey(artistName(r).replace(/ présente$/i,''))===artistKey(t.artist)
const sameTitle=(r,t)=>!!folded(t.album)&&folded(r.title)===folded(t.album)
const songKey=s=>folded(String(s).replace(/\s*[[(](?:feat\.? |featuring |remaster|\d{4} remaster|bonus track)[^\])]*[\])]/gi,'').replace(/\s+- (?:\d{4} )?remaster(?:ed)?.*$/i,''))
const size=r=>r.media.reduce((n,m)=>n+m['track-count'],0)
function digital(r,t){
 return sameCredit(r,t)&&r.status==='Official'&&r.media?.length&&r.media.every(m=>m.format==='Digital Media')&&
  !/\b(clean|censored|instrumental|karaoke|demo|tribute)\b/i.test(r.disambiguation||'')
}
function region(r,country){
 const codes=[r.country,...(r['release-events']||[]).flatMap(e=>e.area?.['iso-3166-1-codes']||[])]
 return country&&codes.includes(country)?3:codes.includes('XW')?2:codes.some(Boolean)?1:0
}
function streamingLinks(rows,t){
 const sets={spotify:new Set(),apple:new Set(),amazon:new Set()},scores={}
 for(const r of rows){
  if(!digital(r,t)||!sameTitle(r,t)||size(r)!==t.count||
    /deluxe|expanded|anniversary|bonus/i.test(r.disambiguation||''))continue
  const score=region(r,t.country)
  for(const rel of r.relations||[]){
   if(rel.ended||!rel.url)continue
   for(const provider of Object.keys(sets)){
    const url=albumMemory.canonical(provider,rel.url.resource)
    if(!url||scores[provider]>score)continue
    if(scores[provider]!==score)sets[provider].clear()
    scores[provider]=score
    sets[provider].add(url)
   }
  }
 }
 return Object.fromEntries(Object.entries(sets).filter(([,s])=>s.size===1).map(([k,s])=>[k,...s]))
}
async function verifySequence(rows,t,lookup){
 if(!Array.isArray(t.titles)||t.titles.length!==t.count||t.count<5)return ''
 const candidates=rows.filter(r=>digital(r,t)&&uuid.test(r.id)&&Math.abs(size(r)-t.count)<=2&&
  r.relations?.some(x=>!x.ended&&albumMemory.canonical('spotify',x.url?.resource)))
 if(candidates.length>6)return ''
 const ids=new Set()
 let best=-1
 for(const r of candidates){
  // Rank only editions whose ordered tracks pass the checks below.
  const year=Number(r.date?.slice(0,4))
  const score=100*(2-Math.abs(size(r)-t.count))+20*region(r,t.country)+
   (year&&Number(t.year)===year?8:0)-(/remaster/i.test(r.disambiguation||'')?4:0)+
   (year>1900&&year<2200?year/1000:0)
  if(score<best)continue
  const detail=await lookup('release/'+r.id,{inc:'recordings'})
  const tracks=detail.media.flatMap(m=>m.tracks)
  const n=Math.min(tracks.length,t.count)
  if(tracks.length!==size(r)||n<Math.max(tracks.length,t.count)*0.8)continue
  let aligned=0
  const consistent=tracks.slice(0,n).every((v,i)=>{
   const local=songKey(t.titles[i]),remote=songKey(v.title)
   if(!local||!remote)return false
   if(local===remote){aligned++;return true}
   // A medley may credit its second movement only in one catalog.
   const first=s=>songKey(String(s).split(/\s+\/\s+/)[0])
   if(first(t.titles[i])===first(v.title))return true
   if(!(v.length>0&&t.durations?.[i]>0&&Math.abs(v.length-t.durations[i])<1000))return false
   const main=s=>folded(String(s).split(/\s+[([]/)[0])
   if(main(v.title)&&main(v.title)===main(t.titles[i]))aligned++
   return true
  })
  if(!consistent||aligned<n*0.8)continue
  if(score>best)ids.clear()
  best=score
  for(const x of r.relations){
   const url=albumMemory.canonical('spotify',x.url?.resource)
   if(!x.ended&&url)ids.add(url)
  }
 }
 return ids.size===1?[...ids][0]:''
}
async function resolveLinks(t,lookup=mb){
 if(!t||!Number.isSafeInteger(t.count)||t.count<1||
    ![t.album,t.artist].every(v=>typeof v==='string'&&v.trim()&&v.length<=150))return {}
 const id=String(t.catalogAlbumId||'')
 let group
 if(id.startsWith('mb:'))group=id.slice(3)
 else if(id.startsWith('mbr:')&&uuid.test(id.slice(4))){
  group=(await lookup('release/'+id.slice(4),{inc:'release-groups'}))['release-group']?.id
 }else{
  const title='releasegroup:"'+quote(baseTitle(t.album))+'"',artist='artist:"'+quote(t.artist)+'"'
  let data
  try{data=await lookup('release-group/',{query:title+' AND '+artist,limit:'12'})}
  catch(err){
   if(!/50[23]/.test(err.message))throw err
   data=await lookup('release-group/',{query:artist+' AND '+title,limit:'25'})
  }
  const groups=(data['release-groups']||[]).filter(r=>sameCredit(r,t)&&(sameTitle(r,{album:baseTitle(t.album)})||(/^\d{4}$/.test(t.year)&&sameTitle(r,{album:t.album+' '+t.year}))))
  const studio=groups.filter(r=>r['primary-type']==='Album'&&!r['secondary-types']?.length)
  const matches=studio.length?studio:groups.filter(r=>['Album','EP'].includes(r['primary-type'])&&!r['secondary-types']?.some(s=>['Live','Demo','Remix'].includes(s)))
  if(matches.length!==1)return {}
  group=matches[0].id
 }
 if(!uuid.test(group||''))return {}
 const query={'release-group':group,inc:'media artist-credits url-rels',limit:'100'}
 const rows=[]
 do{
  const page=await lookup('release/',rows.length?{...query,offset:String(rows.length)}:query)
  if(!page.releases?.length||page['release-count']>1000)return {}
  rows.push(...page.releases)
  if(!(page['release-count']>rows.length))break
 }while(rows.length<1000)
 const links=streamingLinks(rows,t)
 if(!links.spotify){
  const url=await verifySequence(rows,t,lookup)
  if(url)links.spotify=url
 }
 return links
}
module.exports.resolveLinks=resolveLinks

