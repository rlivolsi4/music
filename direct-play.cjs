// Resolve recordings locally. Never pass user input as AppleScript source.
const {execFile}=require('node:child_process')
const links=require('./music-links.cjs')
const track=/^spotify:track:[a-zA-Z0-9]{22}$/
const clean=s=>String(s||'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase()
const readSpotify=`tell application id "com.spotify.client"
 if not running then return ""
 set song to current track
 return (id of song) & linefeed & (name of song) & linefeed & (artist of song) & linefeed & (album of song)
end tell`
const playSpotify=`on run argv
 tell application id "com.spotify.client"
  if not running then launch
  if (count argv) = 2 and (item 1 of argv) starts with "spotify:track:" then
   play track (item 1 of argv) in context (item 2 of argv)
  else
   play track (item 1 of argv)
  end if
  repeat 16 times
   delay 0.15
   try
    if player state is playing then
     if (item 1 of argv) starts with "spotify:album:" then
      if (album of current track) is (item 2 of argv) then return "sent"
     else if (id of current track) is (item 1 of argv) then
      return "sent"
     end if
    end if
   end try
  end repeat
  return "unconfirmed"
 end tell
end run`
const playApple=`on run argv
 set wantedTitle to item 1 of argv
 set wantedArtist to item 2 of argv
 set wantedAlbum to item 3 of argv
 tell application id "com.apple.Music"
  set candidates to every track of library playlist 1 whose name is wantedTitle and artist is wantedArtist
  set chosenSong to missing value
  repeat with candidateTrack in candidates
   if wantedAlbum is "" or album of candidateTrack is wantedAlbum then
    if chosenSong is not missing value then return "ambiguous"
    set chosenSong to contents of candidateTrack
   end if
  end repeat
  if chosenSong is missing value then return "missing"
  play chosenSong
  return "played"
 end tell
end run`
const run=(source,...args)=>new Promise((resolve,reject)=>{
 execFile('/usr/bin/osascript',['-e',source,'--',...args],{timeout:12000,maxBuffer:16384},(err,out)=>err?reject(err):resolve(out.trimEnd()))
})
function spotifyUri(t){
 if(!t.url)return ''
 return links.applicationUrl('spotify',links.link('spotify',t))
}
module.exports=function(db,execute=run){
 db.exec(`CREATE TABLE IF NOT EXISTS spotify_matches(title TEXT,artist TEXT,album TEXT,uri TEXT,PRIMARY KEY(title,artist,album));
 CREATE INDEX IF NOT EXISTS history_track_lookup ON spotify_history(title COLLATE NOCASE, artist COLLATE NOCASE)`)
 const remember=db.prepare('INSERT OR REPLACE INTO spotify_matches VALUES(?,?,?,?)')
 const local=db.prepare('SELECT album,uri FROM spotify_matches WHERE title=? AND artist=?')
 const history=db.prepare('SELECT DISTINCT album,uri FROM spotify_history WHERE title=? COLLATE NOCASE AND artist=? COLLATE NOCASE')
 function find(t){
  for(const stmt of [local,history]){
   const rows=stmt.all(clean(t.title),clean(t.artist)).filter(r=>track.test(r.uri)&&(!t.album||clean(t.album)===clean(r.album)))
   const ids=new Set(rows.map(r=>r.uri))
   if(ids.size)return ids.size===1?[...ids][0]:null
  }
  return null
 }
 let learning=false,revision=0
 function setLearning(enabled){
  learning=enabled===true
  revision++
 }
 async function currentRecording(expected){
  const [uri,title,artist,album,...extra]=(await execute(readSpotify)).split('\n')
  if(extra.length||!track.test(uri)||!title||!artist)return false
  if(expected&&(clean(expected.title)!==clean(title)||clean(expected.artist)!==clean(artist)||(expected.album&&clean(expected.album)!==clean(album))))return false
  return {uri,title,artist,album}
 }
 async function capture(expected){
  if(!learning)return false
  const start=revision
  const match=await currentRecording(expected)
  if(!match||start!==revision||!learning)return false
  const {uri,title,artist,album}=match
  remember.run(clean(title),clean(artist),clean(album),uri)
  return true
 }
 let busy=false
 async function play(service,t){
  if(busy)return 'busy'
  busy=true
  try{
   links.link(service,t)
   if(service==='apple'&&t.type==='track'){
    links.link(service,{...t,url:''})
    return await execute(playApple,t.title,t.artist,String(t.album||'').slice(0,1000))
   }
   if(service!=='spotify')return 'missing'
   let uri=spotifyUri(t)||(t.type==='track'&&find(t))
   if(!uri&&t.type==='track'&&t.checkCurrent===true)uri=(await currentRecording(t))?.uri
   if(!uri)return 'missing'
   const context=t.type==='track'&&t.albumUrl?spotifyUri({type:'album',url:t.albumUrl}):''
   const extra=t.type==='album'?[String(t.album||'').slice(0,1000)]:context?[context]:[]
   const result=await execute(playSpotify,uri,...extra)
   return result==='unconfirmed'?'failed':'sent'
  }catch(e){return /-1743|not authorized/i.test(e.message)?'denied':'failed'}
  finally{busy=false}
 }
 // Only expose availability to the renderer, never the history rows.
 function available(items){
  if(!Array.isArray(items)||items.length>100)return []
  return items.map(t=>!!(t&&typeof t.title==='string'&&typeof t.artist==='string'&&
   t.title.trim()&&t.artist.trim()&&t.title.length+t.artist.length<=1000&&find(t)))
 }
 return {play,capture,available,setLearning,clear:()=>{revision++;db.exec('DELETE FROM spotify_matches')}}
}
module.exports.scripts={playSpotify,playApple,readSpotify}
