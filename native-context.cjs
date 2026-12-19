// The renderer chooses a menu kind and state, never executable menu definitions.
module.exports=function({ipcMain,Menu,BrowserWindow,clipboard}){
 ipcMain.handle('library-context-menu',(event,kind,text,service,personal,state)=>{
  const groups={album:[['open','Open album'],['play','Play on Spotify'],['room','Open listening room'],['next','Add to Up Next'],['edit','Edit ratings'],null,['copy','Copy album and artist']],song:[['play','Play on Spotify'],['lyrics','Lyrics'],null,['edit','Edit song'],['copy','Copy song and artist']],track:[['play','Play on Spotify'],['lyrics','Lyrics'],null,['details','Score and notes'],['favorite',state?.favorite===true?'Remove album favorite':'Favorite on this album'],['collection','Song collection…'],null,['copy','Copy song and artist']]};
  groups.trackGreat=groups.track;
  const name=require('./music-links.cjs').services[service]?.name||'Spotify';for(const rows of new Set(Object.values(groups)))for(const row of rows)if(row?.[0]==='play')row[1]=state?.intent==='pause'?'Pause album':state?.intent==='resume'?'Resume album':state?.intent==='find'?'Find in '+name:state?.intent==='library'?'Try Music Library':state?.intent==='play'?'Play on '+name:'Open in '+name;
  const rows=typeof kind==='string'&&Object.hasOwn(groups,kind)?groups[kind]:null,window=BrowserWindow.fromWebContents(event.sender);if(!rows||!window||typeof text!=='string'||text.length>1200)return null;
  return new Promise(resolve=>{const items=rows.map(row=>row?{label:row[1],click:()=>{if(row[0]==='copy')clipboard.writeText(text);resolve(row[0]);}}:{type:'separator'});Menu.buildFromTemplate(items).popup({window,callback:()=>resolve(null)});});
 });
};
