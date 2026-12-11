// External navigation only: no playback API, authentication, or automatic matching.
const services={spotify:{name:'Spotify',host:'open.spotify.com'},apple:{name:'Apple Music',host:'music.apple.com'},amazon:{name:'Amazon Music',host:'music.amazon.com'}};
function link(service,target){
 if(!Object.hasOwn(services,service))throw Error('Choose a supported music service.');
 if(!target||!['album','track'].includes(target.type))throw Error('Choose an album or song.');
 if(target.url){if(typeof target.url!=='string'||target.url.length>2000)throw Error('Paste a full music service link.');let url;try{url=new URL(target.url);}catch{throw Error('Paste a full music service link.');}
  if(url.protocol!=='https:'||url.hostname!==services[service].host||url.username||url.password||url.port)throw Error('Paste a link from '+services[service].name+'.');
  const valid=service==='spotify'?/^\/(?:intl-[a-z]{2}\/)?(?:album|track)\/[A-Za-z0-9]{22}\/?$/.test(url.pathname):service==='apple'?/^\/(?:[a-z]{2}\/)?(?:album|song)\/[^/]+\/\d+\/?$/.test(url.pathname):/^\/(?:albums|tracks)\/[A-Za-z0-9]+\/?$/.test(url.pathname);
  if(!valid)throw Error('Paste an album or song link from '+services[service].name+'.');
  if(service==='spotify'&&!url.pathname.includes('/'+target.type+'/'))throw Error('Choose a '+target.type+' link.');
  // Remove tracking parameters while retaining Apple song and Amazon track selection.
  const keep=service==='apple'?['i']:service==='amazon'?['trackAsin']:[];for(const key of [...url.searchParams.keys()])if(!keep.includes(key))url.searchParams.delete(key);url.hash='';return {url:url.toString(),search:false};
 }
 const title=target.type==='track'?target.title:target.album,artist=target.artist;
 if(typeof title!=='string'||!title.trim()||typeof artist!=='string'||!artist.trim()||title.length+artist.length>1000)throw Error('Enter a title and artist first.');
 const query=title.trim()+' '+artist.trim();return {url:service==='spotify'?'https://open.spotify.com/search/'+encodeURIComponent(query):service==='apple'?'https://music.apple.com/us/search?term='+encodeURIComponent(query):'https://music.amazon.com/search/'+encodeURIComponent(query),search:true};
}
module.exports={services,link};
