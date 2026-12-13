const fs=require('node:fs'),path=require('node:path');
// Verified offline anniversaries; the daily catalog supplies the rest.
const seeds=[{id:'seed-abba',album:'ABBA: The Album',artist:'ABBA',date:'1977-12-12',url:'https://abbasite.com/discography/'},{id:'seed-sandinista',album:'Sandinista!',artist:'The Clash',date:'1980-12-12',url:'https://www.wwcfradio.org/today-in-rock-roll-history-december-12th/'}];
function select(rows,today){const md=today.slice(5),year=Number(today.slice(0,4));const seen=new Set();return rows.filter(r=>/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&r.date.slice(5)===md&&Number(r.date.slice(0,4))<year&&r.album&&r.artist).filter(r=>{const k=r.album.toLowerCase()+'|'+r.artist.toLowerCase();if(seen.has(k))return false;seen.add(k);return true;}).sort((a,b)=>a.date.localeCompare(b.date)).map(r=>({...r,years:year-Number(r.date.slice(0,4))}));}
function create(directory,request=fetch){let flight=null,last='',retryAt=0;const cacheFile=path.join(directory,'on-this-day-cache.json');
 return async function(today){if(!/^\d{4}-\d{2}-\d{2}$/.test(today)||(!Number.isFinite(new Date(today+'T12:00:00Z').getTime())||new Date(today+'T12:00:00Z').toISOString().slice(0,10)!==today))throw Error('Invalid calendar day.');
  let cached;try{cached=JSON.parse(fs.readFileSync(cacheFile,'utf8'));}catch{}
  if(cached?.day===today&&Array.isArray(cached.rows))return {rows:select(cached.rows,today),offline:false};
  if(last===today&&flight)return flight;if(last===today&&Date.now()<retryAt)return {rows:select(seeds,today),offline:true};last=today;
  flight=(async()=>{try{const month=Number(today.slice(5,7)),day=Number(today.slice(8));
   const query=`SELECT DISTINCT ?item ?itemLabel ?artistLabel ?date WHERE { ?item wdt:P31 wd:Q482994; p:P577 ?statement. ?statement ps:P577 ?date; psv:P577 ?value. ?value wikibase:timePrecision ?precision. FILTER(?precision >= 11 && MONTH(?date) = ${month} && DAY(?date) = ${day} && ?date < "${today.slice(0,4)}-01-01T00:00:00Z"^^xsd:dateTime) FILTER NOT EXISTS { ?item wdt:P577 ?earlier. FILTER(?earlier < ?date) } ?item wdt:P175 ?artist. SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } } LIMIT 100`;
   const url=new URL('https://query.wikidata.org/sparql');url.search=new URLSearchParams({query,format:'json'});const response=await request(url,{headers:{'User-Agent':'Sonically/1.2.1 (https://github.com/rlivolsi4/music)','Accept':'application/sparql-results+json'},signal:AbortSignal.timeout(20000)});if(!response.ok)throw Error('Catalog unavailable');const data=await response.json();if(!Array.isArray(data.results?.bindings))throw Error('Invalid catalog data');
   const rows=select(data.results.bindings.map(b=>({id:b.item?.value?.split('/').pop(),album:b.itemLabel?.value,artist:b.artistLabel?.value,date:b.date?.value?.slice(0,10),url:b.item?.value?.replace('http:','https:').replace('/entity/','/wiki/')})).filter(r=>/^Q\d+$/.test(r.id)&&!/^Q\d+$/.test(r.album)&&!/^Q\d+$/.test(r.artist)),today);const merged=select([...rows,...seeds],today);try{fs.mkdirSync(directory,{recursive:true});fs.writeFileSync(cacheFile,JSON.stringify({day:today,rows:merged}));}catch{}return {rows:merged,offline:false};
  }catch{retryAt=Date.now()+15*60*1000;return {rows:select(seeds,today),offline:true};}finally{flight=null;}})();return flight;
 };
}
module.exports={create,select};
