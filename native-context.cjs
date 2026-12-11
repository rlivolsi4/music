// The renderer chooses a menu kind, never executable menu definitions.
module.exports=function({ipcMain,Menu,BrowserWindow,clipboard}){
 ipcMain.handle('library-context-menu',(event,kind,text,service,personal)=>{
  const groups={album:[['open','Open album'],['play','Play on Spotify'],['room','Open listening room'],['next','Add to Up Next'],['edit','Edit ratings'],['copy','Copy album and artist']],song:[['play','Play on Spotify'],['lyrics','Lyrics'],['edit','Edit song'],['copy','Copy song and artist']],track:[['play','Play on Spotify'],['lyrics','Lyrics'],['favorite','Toggle album favorite'],['details','Score & notes'],['alltime','Add to all-time greats'],['honorable','Honorable mention…'],['copy','Copy song and artist']]};
  groups.trackGreat=groups.track.map(row=>row[0]==='alltime'?['alltime','Edit all-time great…']:row);
  const name=require('./music-links.cjs').services[service]?.name||'Spotify';for(const rows of Object.values(groups))for(const row of rows)if(row[0]==='play')row[1]=personal&&service==='spotify'?'Play on Spotify':'Open in '+name;
  const rows=typeof kind==='string'&&Object.hasOwn(groups,kind)?groups[kind]:null,window=BrowserWindow.fromWebContents(event.sender);if(!rows||!window||typeof text!=='string'||text.length>1200)return null;
  return new Promise(resolve=>{const items=rows.map(([id,label])=>({label,click:()=>{if(id==='copy')clipboard.writeText(text);resolve(id);}}));Menu.buildFromTemplate(items).popup({window,callback:()=>resolve(null)});});
 });
};
