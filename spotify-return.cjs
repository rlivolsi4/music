// Run only during a user-initiated Spotify search. The renderer may be
// suspended when the user switches Spaces, so monitor in the main process.
const {execFile}=require('node:child_process')
const watchScript=`on run argv
 set wantedTitle to item 1 of argv
 set wantedArtist to item 2 of argv
 set wantedAlbum to item 3 of argv
 set visited to false
 tell application id "com.spotify.client"
  repeat with n from 1 to 1000
   if not running and visited then return "left"
   if running and frontmost then
    set visited to true
    try
     if player state is playing then
      set song to current track
      set songID to id of song
      set artistMatches to artist of song is wantedArtist
      if wantedTitle is "" then set artistMatches to artistMatches or (album artist of song is wantedArtist)
      if (wantedTitle is "" or name of song is wantedTitle) and artistMatches and (wantedAlbum is "" or album of song is wantedAlbum) then
       if (id of current track is songID) and player state is playing and frontmost then return "matched"
      end if
     end if
    end try
   else if visited or n > 30 then
    return "left"
   end if
   delay 0.3
  end repeat
 end tell
 return "timeout"
end run`
module.exports=function({app,launch=execFile,capture}){
 let active
 function cancel(){
  const request=active
  active=null
  if(!request)return
  request.window.removeListener('closed',cancel)
  request.window.removeListener('focus',cancel)
  request.window.removeListener('minimize',cancel)
  request.child?.kill()
 }
 function watch(window,target,direct=false){
  cancel()
  if(!window||window.isDestroyed()||window.isMinimized())return
  const fields=[target.type==='track'?target.title:'',target.artist,target.album||'']
  if(fields.some(s=>typeof s!=='string'||s.length>1000||s.includes('\0')))return
  const request={window}
  active=request
  for(const event of ['closed','focus','minimize'])window.once(event,cancel)
  // Direct playback already confirmed the recording by URI. Only restore
  // focus after Spotify finishes activating its window. Leave other apps alone.
  const script=direct?`tell application id "com.spotify.client"
 if not running or not frontmost then return "left"
 delay 0.22
 if running and frontmost then return "matched"
end tell`:watchScript
  request.child=launch('/usr/bin/osascript',['-e',script,'--',...fields.map(s=>s.trim())],{timeout:direct?900:300000},(error,out)=>{
   if(active!==request)return
   request.child=null
   cancel()
   if(error||out.trim()!=='matched'||window.isDestroyed()||window.isMinimized()||window.isFocused())return
   if(!direct&&target.type==='track'&&capture)capture(target).catch(()=>{})
   app.focus({steal:true})
   window.show()
   window.focus()
  })
 }
 return {cancel,watch}
}
module.exports.script=watchScript
