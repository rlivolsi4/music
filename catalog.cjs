const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const cache=new Map();const last={apple:0,mb:0};
const normalize=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/^the\s+/,'').replace(/\s*\([^)]*remaster[^)]*\)/g,'').replace(/\s*[-–]\s*(?:\d{4}\s*)?remaster.*$/,'').replace(/[^a-z0-9]/g,'');
const artistMatches=(a,b)=>normalize(a)===normalize(b)||normalize(String(a).split(/\s+(?:and|with|feat\.?|featuring)\s+|\s*[&,]\s*/i)[0])===normalize(String(b).split(/\s+(?:and|with|feat\.?|featuring)\s+|\s*[&,]\s*/i)[0]);
const {bestMatch,confirms,compatible}=require('./edition-match.js');
const flights=new Map();
async function json(url,service){const key=String(url);if(cache.has(key))return cache.get(key);if(flights.has(key))return flights.get(key);const deadline=Date.now()+11500;const run=(async()=>{for(let attempt=0;attempt<2;attempt++){const wait=Math.max(0,(service==='mb'?1200:3100)-(Date.now()-last[service]));if(wait>6500||Date.now()+wait>=deadline)throw Error('Catalog is busy. Try this search again in a moment.');last[service]=Date.now()+wait;await sleep(wait);const r=await fetch(url,{headers:{'User-Agent':'Sonically/1.3.0 (https://github.com/rlivolsi4/music)'},signal:AbortSignal.timeout(Math.max(1,Math.min(6500,deadline-Date.now())))});if((r.status===503||r.status===502)&&attempt===0)continue;if(!r.ok)throw Error('Catalog request failed ('+r.status+'). Try again later.');const data=await r.json();if(cache.size>=100)cache.delete(cache.keys().next().value);cache.set(key,data);return data;}})();flights.set(key,run);try{return await run;}finally{flights.delete(key);}}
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
async function search(query){if(query?.group)return editions(query.group);const album=typeof query==='object'?String(query.album||''):'',artist=typeof query==='object'?String(query.artist||''):'';const term=typeof query==='string'?query:album+' '+artist;if(!term.trim())throw Error('Enter an album and artist.');let results=[];let failed=false;
try{results=(await apple('search',{term:term.slice(0,250),entity:'album',media:'music',limit:'50',country:'US',explicit:'Yes'})).map(x=>({id:x.collectionId,album:x.collectionName,artist:x.artistName,year:(x.releaseDate||'').slice(0,4),count:x.trackCount,edition:({explicit:'Explicit',cleaned:'Clean'})[x.collectionExplicitness],kind:/ - (Single|EP)$/i.test(x.collectionName)?'Single':'Album',source:'Apple'}));}catch(e){failed=true;}
// Use the broader community catalog when the store has no exact album/artist match.
if(!album||!bestMatch(results,album,artist,'')){try{const q=album?'releasegroup:"'+quote(album)+'" AND artist:"'+quote(artist.replace(/^the\s+/i,''))+'"':quote(term);const data=await mb('release-group/',{query:q,limit:'12'});const fallback=(data['release-groups']||[]).filter(x=>!x['secondary-types']?.includes('Live')).map(x=>({id:'mb:'+x.id,album:x.title,artist:artistName(x),year:(x['first-release-date']||'').slice(0,4),edition:'View editions →',kind:x['primary-type']||'',source:'MusicBrainz'}));results=[...fallback,...results];}catch(e){if(failed)throw e;}}
// A mistyped album title can hide every exact result. Offer the artist's albums too.
if(album&&artist&&!results.some(r=>normalize(r.album)===normalize(album)&&normalize(r.artist)===normalize(artist))){try{const more=await apple('search',{term:artist,entity:'album',media:'music',limit:'100',country:'US',explicit:'Yes'});const ids=new Set(results.map(r=>String(r.id)));for(const x of more){if(normalize(x.artistName)!==normalize(artist)||ids.has(String(x.collectionId)))continue;ids.add(String(x.collectionId));results.push({id:x.collectionId,album:x.collectionName,artist:x.artistName,year:(x.releaseDate||'').slice(0,4),count:x.trackCount,edition:({explicit:'Explicit',cleaned:'Clean'})[x.collectionExplicitness],kind:/ - (Single|EP)$/i.test(x.collectionName)?'Single':'Album',source:'Apple'});}}catch{}}
const words=s=>new Set(String(s).toLowerCase().match(/[a-z0-9]+/g)||[]),wanted=words(album);const overlap=r=>[...words(r.album)].filter(w=>wanted.has(w)&&w.length>2).length;
return results.sort((a,b)=>{const weight=r=>(artistMatches(r.artist,artist)?4:0)+(normalize(r.album)===normalize(album)?8:0)+(r.kind==='Album'?6:0);return weight(b)-weight(a)||overlap(b)-overlap(a);});}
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
