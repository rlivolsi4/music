const {app,BrowserWindow,ipcMain,dialog,Menu}=require('electron');
const path=require('node:path'),fs=require('node:fs'),edition=require('./edition-config.cjs');
// Keep the Keychain namespace stable across the Personal → Plus rename.
app.setName?.(edition.storageName||edition.name);
app.setAboutPanelOptions({applicationName:edition.name});
app.setPath('userData',process.env.SONICALLY_DATA_DIR||process.env.MUSICBOOK_DATA_DIR||path.join(app.getPath('appData'),edition.dataDirectory));
let db;
const ratingModel=require('./rating-model.js');
const genres=require('./genres.js');
const score=x=>ratingModel.overall(x.ratings);
function validate(x){
 if(x?.listeningFormat!==undefined&&!['','record','cd','streaming'].includes(x.listeningFormat))throw Error('Choose Record, CD, or Streaming.');
 require('./track-lyrics.js').validate(x?.trackAnnotations);
 if(!x||typeof x.album!=='string'||!x.album.trim()||typeof x.artist!=='string'||!x.artist.trim())throw Error('Album and artist are required.');
 if(!Array.isArray(x.ratings)||x.ratings.length!==5||x.ratings.some(v=>v!==null&&(typeof v!=='number'||!Number.isFinite(v)||v<0||v>10)))throw Error('Ratings must be between 0 and 10.');
 if(x.notesFormat!==undefined&&!['plain','markdown'].includes(x.notesFormat))throw Error('Choose a supported review format.');
 if(x.trackRatings!==undefined&&(!x.trackRatings||typeof x.trackRatings!=='object'||Array.isArray(x.trackRatings)||Object.keys(x.trackRatings).length>1000||Object.entries(x.trackRatings).some(([k,v])=>k.length>500||typeof v!=='number'||!Number.isFinite(v)||v<0||v>10)))throw Error('Song scores must be between 0 and 10, or left blank.');
 if(x.trackNotes!==undefined&&(!x.trackNotes||typeof x.trackNotes!=='object'||Array.isArray(x.trackNotes)||Object.keys(x.trackNotes).length>1000||Object.entries(x.trackNotes).some(([k,v])=>k.length>500||typeof v!=='string'||v.length>10000)))throw Error('Track notes must be text, with at most 10,000 characters per track.');
 if(x.personalConnection!=null&&(typeof x.personalConnection!=='number'||!Number.isFinite(x.personalConnection)||x.personalConnection<0||x.personalConnection>10))throw Error('Personal connection must be between 0 and 10, or left blank.');
 if(x.journal!==undefined&&(!Array.isArray(x.journal)||x.journal.some(e=>!e||typeof e.text!=='string'||!e.text.trim()||typeof e.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(e.date))))throw Error('Journal entries need a date and note.');
 if(x.lastListenedOn!=null&&(typeof x.lastListenedOn!=='string'||(x.lastListenedOn!==''&&(!/^\d{4}-\d{2}-\d{2}$/.test(x.lastListenedOn)||(Number.isNaN(Date.parse(x.lastListenedOn+'T12:00:00Z'))||new Date(x.lastListenedOn+'T12:00:00Z').toISOString().slice(0,10)!==x.lastListenedOn)))))throw Error('Choose a valid last listened date.');
 return {...x,genre:genres.normalize(x.genre),status:ratingModel.status(x),album:x.album.trim(),artist:x.artist.trim(),score:score(x)};
}
app.whenReady().then(()=>{
 require('./application-menu.cjs')({Menu,edition});

 require('./native-context.cjs')({ipcMain,Menu,BrowserWindow,clipboard:require('electron').clipboard});
 if(app.dock&&fs.existsSync(path.join(__dirname,'assets/musicbook-icon.png')))app.dock.setIcon(path.join(__dirname,'assets/musicbook-icon.png'));
 const {DatabaseSync}=require('node:sqlite');
 db=new DatabaseSync(path.join(app.getPath('userData'),'musicbook.sqlite'));
 db.exec('CREATE TABLE IF NOT EXISTS album_trash (album_id INTEGER PRIMARY KEY, removed_at TEXT NOT NULL)');
 db.exec('CREATE TABLE IF NOT EXISTS albums (id INTEGER PRIMARY KEY, data TEXT NOT NULL); CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)');
 db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES ('imported','yes')").run();
 db.exec('CREATE TABLE IF NOT EXISTS songs (id INTEGER PRIMARY KEY, data TEXT NOT NULL)');
 const libraryState=require('./library-state.cjs')(db);
 const historyDb=new DatabaseSync(path.join(app.getPath('userData'),'spotify-history.sqlite'));
 const spotifyHistory=require('./spotify-history.cjs')(historyDb);
 if(edition.personal){
 const direct=require('./direct-play.cjs')(historyDb);
 const spotifyReturn=require('./spotify-return.cjs')({app,capture:direct.capture});
 let playbackRequest=0;
 app.on('before-quit',spotifyReturn.cancel);
 ipcMain.handle('record-play',async(event,service,target)=>{
  const request=++playbackRequest;
  spotifyReturn.cancel();
  const owner=BrowserWindow.fromWebContents(event.sender);
  const foreground=service==='spotify'&&owner?.isFocused();
  const status=await direct.play(service,target);
  if(request===playbackRequest&&foreground&&status==='sent'&&!owner.isDestroyed()&&!owner.isFocused())spotifyReturn.watch(owner,target,true);
  return status;
 });
 ipcMain.handle('record-search',async(event,target)=>{
  const request=++playbackRequest;
  spotifyReturn.cancel();
  const owner=BrowserWindow.fromWebContents(event.sender);
  const query={...target,url:''};
  const result=await require('./music-links.cjs').open('spotify',query,{app,shell:require('electron').shell});
  if(request===playbackRequest&&result.application)spotifyReturn.watch(owner,query);
  return result;
 });
 ipcMain.handle('record-available',(_,items)=>direct.available(items));
 ipcMain.handle('record-learning',(_,enabled)=>direct.setLearning(enabled));
 ipcMain.handle('record-learn',(_,expected)=>direct.capture(expected).catch(()=>false));
 ipcMain.handle('record-forget',()=>direct.clear());
 const macPlayback=require('./mac-playback.cjs')();ipcMain.handle('mac-playback-current',()=>macPlayback.current());ipcMain.handle('mac-playback-control',(_,action,value)=>macPlayback.control(action,value));ipcMain.handle('mac-playback-stop',()=>macPlayback.stop());app.on('before-quit',()=>macPlayback.stop());

 }
 const albumReview=require('./album-review.cjs')({db,changed:()=>automaticBackups.changed()});ipcMain.handle('album-track-details-get',(_,id,title)=>albumReview.getTrackDetails(id,title));ipcMain.handle('album-track-details-save',(_,id,title,value,expected)=>albumReview.saveTrackDetails(id,title,value,expected));ipcMain.handle('album-track-note-get',(_,id,title)=>albumReview.getTrack(id,title));ipcMain.handle('album-track-note-save',(_,id,title,text,expected)=>albumReview.saveTrack(id,title,text,expected));ipcMain.handle('album-review-get',(_,id)=>albumReview.get(id));ipcMain.handle('album-review-save',(_,id,text,expected)=>albumReview.save(id,text,expected));const songNotes=require('./song-notes.cjs')({db,changed:()=>automaticBackups.changed()});ipcMain.handle('song-note-get',(_,target)=>songNotes.get(target));ipcMain.handle('song-note-save',(_,target,text)=>songNotes.save(target,text));const lyrics=require('./lyrics.cjs')({db,cachePath:path.join(app.getPath('userData'),'lyric-cache.json'),changed:()=>automaticBackups.changed()});ipcMain.handle('lyrics-resolve',(_,target)=>lyrics.resolve(target));ipcMain.handle('lyrics-version',(_,target,id,query)=>lyrics.selectVersion(target,id,query));ipcMain.handle('lyrics-lookup',(_,target)=>lyrics.lookup(target));ipcMain.handle('lyrics-notes',(_,target)=>lyrics.notes(target));ipcMain.handle('lyrics-save',(_,target,note)=>lyrics.save(target,note));ipcMain.handle('lyrics-remove',(_,target,id)=>lyrics.remove(target,id));
 ipcMain.handle('music-service-link',(_,service,target)=>require('./music-links.cjs').link(service,target));
 ipcMain.handle('music-service-open',(_,service,target)=>require('./music-links.cjs').open(service,target,{app,shell:require('electron').shell}));
 const transfer=require('./history-transfer.cjs')({database:path.join(app.getPath('userData'),'spotify-history.sqlite')});
 const owner=event=>event.sender?.id??0;
 ipcMain.handle('history-stage',(event,files)=>transfer.stage(owner(event),files));
 ipcMain.handle('history-pick',async event=>{const result=await dialog.showOpenDialog({title:'Choose Spotify extended history',properties:['openFile','multiSelections'],filters:[{name:'Spotify history',extensions:['zip','json']}]});return result.canceled?null:transfer.stage(owner(event),result.filePaths);});
 ipcMain.handle('history-commit',async(event,token)=>{const result=await transfer.commit(owner(event),token,value=>{if(!event.sender?.isDestroyed?.())event.sender?.send?.('history-progress',value);});historySummaries.invalidate();return result;});
 const historySummaries=require('./history-summaries.cjs')({database:path.join(app.getPath('userData'),'spotify-history.sqlite')});app.on('before-quit',()=>historySummaries.dispose());
 if(edition.personal)ipcMain.handle('record-review',(_,tracks)=>historySummaries.review(tracks));
 ipcMain.handle('history-summary',(_,year)=>historySummaries.summary(year));
 ipcMain.handle('history-import',async()=>{const result=await dialog.showOpenDialog({title:'Import Spotify listening history',properties:['openFile','multiSelections'],filters:[{name:'Spotify history',extensions:['zip','json']}]});if(result.canceled)return null;const imported=spotifyHistory.importFiles(result.filePaths);historySummaries.invalidate();return imported;});
 const automaticBackups=require('./automatic-backups.cjs')({db,directory:path.join(app.getPath('userData'),'backups','automatic'),DatabaseSync});
 const updates=require('./app-updates.cjs')({app,autoUpdater:require('electron').autoUpdater,shell:require('electron').shell,beforeInstall(){if(transfer.busy())throw Error('Wait for your history import to finish before updating.');automaticBackups.changed();if(!automaticBackups.flush())throw Error('Couldn’t create a recovery copy. Save a backup before updating.');}});
 ipcMain.handle('release-info',()=>({...require('./release-notes.js'),edition:edition.edition,appName:edition.name,installedVersion:require('./package.json').version,hasLibrary:!!db.prepare('SELECT id FROM albums WHERE id NOT IN (SELECT album_id FROM album_trash) LIMIT 1').get()||!!db.prepare('SELECT id FROM songs LIMIT 1').get()||!!historyDb.prepare('SELECT id FROM spotify_history LIMIT 1').get()}));
 ipcMain.handle('update-status',()=>updates.status());ipcMain.handle('update-check',()=>updates.check());ipcMain.handle('update-releases',()=>updates.openReleases());ipcMain.handle('update-install',()=>updates.install());
 const libraryRestore=require('./restore-library.cjs')({db,DatabaseSync,validate,directory:path.join(app.getPath('userData'),'backups','before-restore')});
 let restoring=false;
 ipcMain.handle('restore-library',async()=>{if(restoring)throw Error('A restore is already in progress.');if(syncState.running)throw Error('Wait for artwork sync to finish before restoring.');restoring=true;try{const choice=await dialog.showOpenDialog({title:'Restore a Sonically library',defaultPath:path.join(app.getPath('userData'),'backups'),properties:['openFile'],filters:[{name:'Sonically backups',extensions:['json','sqlite']}]});if(choice.canceled||!choice.filePaths.length)return null;const data=libraryRestore.prepare(choice.filePaths[0]);const answer=await dialog.showMessageBox({type:'warning',message:'Restore this library?',detail:data.count+' album'+(data.count===1?'':'s')+' and '+data.songs.length+' song'+(data.songs.length===1?'':'s')+' will replace your current album and song collection. A recovery copy of your current library will be saved first. Spotify listening history and appearance settings stay as they are.',buttons:['Cancel','Restore library'],defaultId:0,cancelId:0,noLink:true});if(answer.response!==1)return null;const result=libraryRestore.apply(data);syncState={running:false,total:0,processed:0,updated:0,review:[],failed:[],current:'',cancelled:false};automaticBackups.changed();return result;}finally{restoring=false;}});

 ipcMain.handle('automatic-backup-status',()=>automaticBackups.status());
 ipcMain.handle('automatic-backup-folder',async()=>{fs.mkdirSync(automaticBackups.status().directory,{recursive:true});const error=await require('electron').shell.openPath(automaticBackups.status().directory);if(error)throw Error(error);return true;});
 app.on('before-quit',()=>{automaticBackups.flush();automaticBackups.stop();});
 ipcMain.handle('album-favorite',(_,id,key,value)=>{const result=libraryState.favorite(id,key,value);automaticBackups.changed();return result;});
 ipcMain.handle('listening-state',()=>libraryState.read());
 ipcMain.handle('listening-reorder',(_,ids)=>{const result=libraryState.reorder(ids);automaticBackups.changed();return result;});
 ipcMain.handle('listening-note',(_,id,text,entryId)=>{const album=libraryState.note(id,text,entryId);automaticBackups.changed();return album;});
 ipcMain.handle('listening-change',(_,id,action)=>{const result=libraryState.change(id,action);automaticBackups.changed();return result;});
 ipcMain.handle('restore-album',(_,id)=>{const result=libraryState.restore(id);if(result)automaticBackups.changed();return result;});
 db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES ('songs-imported','yes')").run();
 automaticBackups.initialize();
 const genreMigration=require('./normalize-genres.cjs');
 if(genreMigration.pending(db).length){const folder=path.join(app.getPath('userData'),'backups','genres');fs.mkdirSync(folder,{recursive:true});db.prepare('VACUUM INTO ?').run(path.join(folder,'before-genres-'+Date.now()+'.sqlite'));genreMigration.normalizeAll(db);automaticBackups.changed();}
 const recalculation=require('./recalculate-ratings.cjs');
 if(recalculation.pending(db).length){
  const directory=path.join(app.getPath('userData'),'backups','rating-model');fs.mkdirSync(directory,{recursive:true});
  db.prepare('VACUUM INTO ?').run(path.join(directory,'before-rating-update-'+Date.now()+'.sqlite'));
  recalculation.recalculate(db);automaticBackups.changed();
 }
 const norm=t=>String(t||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 function saveSong(x){if(!x||typeof x.title!=='string'||!x.title.trim()||typeof x.artist!=='string'||!x.artist.trim())throw Error('Song title and artist are required.');if(!['favorite','alltime','honorable'].includes(x.tier))throw Error('Choose a song collection.');let album=null;if(x.albumId){const row=db.prepare('SELECT data FROM albums WHERE id=? AND id NOT IN (SELECT album_id FROM album_trash)').get(Number(x.albumId));if(!row)throw Error('That album is no longer in your collection.');album=JSON.parse(row.data);}const data={...x,title:x.title.trim(),artist:x.artist.trim(),albumId:album?Number(x.albumId):null,albumTitle:album?album.album:String(x.albumTitle||''),rank:Number.isInteger(Number(x.rank))&&Number(x.rank)>0?Number(x.rank):null};
  const duplicate=db.prepare('SELECT id,data FROM songs').all().find(r=>r.id!==x.id&&norm(JSON.parse(r.data).title)===norm(data.title)&&norm(JSON.parse(r.data).artist)===norm(data.artist));if(duplicate)throw Error('That song is already in your Songs collection. Open it there to edit it.');
  if(x.id)db.prepare('UPDATE songs SET data=? WHERE id=?').run(JSON.stringify(data),Number(x.id));else db.prepare('INSERT INTO songs(data) VALUES (?)').run(JSON.stringify(data));return true;
 }
 ipcMain.handle('songs-list',()=>db.prepare('SELECT * FROM songs').all().map(r=>({...JSON.parse(r.data),id:Number(r.id)})));
 ipcMain.handle('songs-reorder',(_,entries)=>{
  const allowed=t=>t==='alltime'||t==='honorable';
  if(!Array.isArray(entries))throw Error('Invalid order.');
  db.exec('BEGIN IMMEDIATE');
  let result;
  try{
   const rows=db.prepare('SELECT id,data FROM songs').all().map(({id,data})=>({id:Number(id),data:JSON.parse(data)}));
   const current=new Map(rows.filter(r=>allowed(r.data.tier)).map(r=>[r.id,r.data]));
   const write=db.prepare('UPDATE songs SET data=? WHERE id=?');
   for(const e of entries){
    const s=current.get(e.id);
    if(!s||s.tier!==e.beforeTier||(s.rank??null)!==e.beforeRank||s.title!==e.title||s.artist!==e.artist)
     throw Error('Songs changed while you were ranking. Reopen Rank songs to use the latest list.');
    if(!allowed(e.tier)||!(e.rank===null||Number.isSafeInteger(e.rank)&&e.rank>0))throw Error('Invalid song position.');
    if(s.tier!==e.tier||(s.rank??null)!==e.rank){
     s.tier=e.tier;s.rank=e.rank;write.run(JSON.stringify(s),e.id);
    }
    current.delete(e.id);
   }
   if(current.size)throw Error('Your collection changed. Reopen Rank songs to try again.');
   result=rows.map(({id,data})=>({...data,id}));
   db.exec('COMMIT');
  }catch(error){db.exec('ROLLBACK');throw error}
  automaticBackups.changed();return result;
 });
 ipcMain.handle('song-save',(_,x)=>{const result=saveSong(x);automaticBackups.changed();return result;});
 ipcMain.handle('song-remove',async(_,id)=>{const answer=await dialog.showMessageBox({message:'Remove this song from your collection?',buttons:['Cancel','Remove song'],defaultId:0,cancelId:0});if(answer.response===1){db.prepare('DELETE FROM songs WHERE id=?').run(Number(id));automaticBackups.changed();return true;}return false;});
 const provider=require('./catalog.cjs');
 const linkStore=require('./link-store.cjs')
 const destinations=linkStore.create(path.join(app.getPath('userData'),'album-links.sqlite'))
 ipcMain.handle('saved-destinations',()=>destinations.rows())
 ipcMain.handle('catalog-links',async(_,t)=>{
  const urls=await provider.resolveLinks(t)
  if(Object.keys(urls).length)destinations.save(linkStore.key(t),urls)
  return urls
 })
 ipcMain.handle('catalog-search',(_,q)=>provider.search(q));
 ipcMain.handle('catalog-details',(_,id)=>provider.details(id));
 ipcMain.handle('spotify-open',async(_,query)=>{if(typeof query!=='string'||!query.trim()||query.length>1000)throw Error('Enter an album and artist.');const link=/^https:\/\/open\.spotify\.com\/album\/[A-Za-z0-9]+$/.test(query.trim())?query.trim():'https://open.spotify.com/search/'+encodeURIComponent(query.trim());await require('electron').shell.openExternal(link);return true;});
 let syncState={running:false,total:0,processed:0,updated:0,review:[],failed:[],current:'',cancelled:false};let cancelSync=false;
 function persistSync(){db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES (?,?)').run('metadata-sync-state',JSON.stringify(syncState));}
 const previousSync=db.prepare("SELECT value FROM settings WHERE key='metadata-sync-state'").get();if(previousSync){try{syncState={...JSON.parse(previousSync.value),running:false,current:''};}catch(e){}}
 async function runSync(){
  const todo=db.prepare('SELECT id,data FROM albums WHERE id NOT IN (SELECT album_id FROM album_trash)').all().filter(r=>{const x=JSON.parse(r.data);return !x.coverData||!x.tracks?.length;});
  cancelSync=false;syncState={running:true,total:todo.length,processed:0,updated:0,review:[],failed:[],current:'',cancelled:false};persistSync();
  // A complete local backup is made before changing any album metadata.
  const backup={version:2,albums:db.prepare('SELECT id,data FROM albums WHERE id NOT IN (SELECT album_id FROM album_trash)').all(),songs:db.prepare('SELECT id,data FROM songs').all()};
  fs.mkdirSync(path.join(app.getPath('userData'),'backups'),{recursive:true});fs.writeFileSync(path.join(app.getPath('userData'),'backups','before-sync-'+Date.now()+'.json'),JSON.stringify(backup));
  try{for(const row of todo){if(cancelSync){syncState.cancelled=true;break;}const x=JSON.parse(row.data);syncState.current=x.album;persistSync();
   try{const results=await provider.search({album:x.album,artist:x.artist});const match=provider.bestMatch(results,x.album,x.artist,x.year);if(!match){syncState.review.push({id:Number(row.id),album:x.album,reason:results.length?'Choose the right album edition':'No match found'});continue;}
    const metadata=await provider.details(match.id);const fresh=db.prepare('SELECT data FROM albums WHERE id=? AND id NOT IN (SELECT album_id FROM album_trash)').get(row.id);if(!fresh)continue;const current=JSON.parse(fresh.data);if(current.album!==x.album||current.artist!==x.artist||current.year!==x.year){syncState.review.push({id:Number(row.id),album:current.album,reason:'Album changed during sync'});continue;}
    if(!provider.confirms(match,metadata)||!provider.compatible(current,metadata)){
     syncState.review.push({id:Number(row.id),album:current.album,reason:'Check edition and track order'});continue;
    }
    let changed=false;if(!current.tracks?.length&&metadata.tracks.length){current.tracks=metadata.tracks;current.catalogAlbumId=metadata.id;current.catalogUrl=metadata.catalogUrl;current.catalogSource=metadata.source;changed=true;}
    if(!current.coverData&&metadata.coverData){current.coverData=metadata.coverData;current.coverOrigin='catalog';if(!current.catalogUrl)current.catalogUrl=metadata.catalogUrl;changed=true;}
    if(changed){db.prepare('UPDATE albums SET data=? WHERE id=?').run(JSON.stringify(current),row.id);automaticBackups.changed();syncState.updated++;}if(!metadata.coverData&&!current.coverData)syncState.review.push({id:Number(row.id),album:x.album,reason:'Cover unavailable; tracks were kept'});
   }catch(e){syncState.failed.push({id:Number(row.id),album:x.album,reason:e.message});}finally{syncState.processed++;persistSync();}}
  }finally{syncState.running=false;syncState.current='';persistSync();}
 }
 ipcMain.handle('sync-start',()=>{if(restoring)throw Error('Finish restoring the library before syncing artwork.');if(syncState.running)return syncState;runSync().catch(e=>{syncState.running=false;syncState.failed.push({album:'Sync',reason:e.message});persistSync();});return syncState;});
 ipcMain.handle('sync-status',()=>syncState);
 ipcMain.handle('sync-cancel',()=>{cancelSync=true;return true;});
 // Session-local revisions avoid serializing every sleeve after a single edit.
 // Triggers participate in the same transaction as the write, including rollback.
 db.exec(`
  CREATE TEMP TABLE album_clock (revision INTEGER NOT NULL);
  INSERT INTO album_clock VALUES(0);
  CREATE TEMP TABLE album_versions (id INTEGER PRIMARY KEY, revision INTEGER NOT NULL);
  CREATE TEMP TRIGGER album_added AFTER INSERT ON main.albums BEGIN
   UPDATE album_clock SET revision=revision+1;
   DELETE FROM album_versions WHERE id=NEW.id;
   INSERT INTO album_versions SELECT NEW.id,revision FROM album_clock;
  END;
  CREATE TEMP TRIGGER album_edited AFTER UPDATE ON main.albums BEGIN
   UPDATE album_clock SET revision=revision+1;
   DELETE FROM album_versions WHERE id IN (OLD.id,NEW.id);
   INSERT INTO album_versions SELECT NEW.id,revision FROM album_clock;
  END;
  CREATE TEMP TRIGGER album_removed AFTER DELETE ON main.albums BEGIN
   DELETE FROM album_versions WHERE id=OLD.id;
  END;
 `);
 const albumIndex=db.prepare('SELECT a.id,coalesce(v.revision,0) AS rev FROM albums a LEFT JOIN album_versions v ON v.id=a.id WHERE a.id NOT IN (SELECT album_id FROM album_trash) ORDER BY a.id');
 const albumRow=db.prepare('SELECT data FROM albums WHERE id=?');
 const externalVersion=db.prepare('PRAGMA data_version');
 ipcMain.handle('album-changes',(_,known=[],version)=>{
  const current=externalVersion.get().data_version;
  const seen=new Map(version===current?known:[]);
  const index=albumIndex.all(),changed=[];
  for(const {id,rev} of index){
   if(seen.get(id)!==rev)changed.push({...JSON.parse(albumRow.get(id).data),id});
  }
  return {version:current,index:index.map(({id,rev})=>[id,rev]),changed};
 });
 ipcMain.handle('list',()=>db.prepare('SELECT * FROM albums WHERE id NOT IN (SELECT album_id FROM album_trash)').all().map(r=>({...JSON.parse(r.data),id:Number(r.id)})));
 ipcMain.handle('save',(_,x)=>{const prior=x.id?db.prepare('SELECT data FROM albums WHERE id=? AND id NOT IN (SELECT album_id FROM album_trash)').get(x.id):null;if(x.id&&!prior)throw Error('This album was removed. Undo the removal before editing it.');const data=validate({...((prior&&JSON.parse(prior.data))||{}),...x});const duplicate=require('./album-identity.js').duplicate(db.prepare("SELECT id,json_extract(data,'$.album') album,json_extract(data,'$.artist') artist FROM albums WHERE id NOT IN (SELECT album_id FROM album_trash)").all().map(r=>({...r,id:Number(r.id)})),data);if(duplicate)return {duplicateId:duplicate.id};if(x.id)db.prepare('UPDATE albums SET data=? WHERE id=?').run(JSON.stringify(data),x.id);else db.prepare('INSERT INTO albums(data) VALUES (?)').run(JSON.stringify(data));automaticBackups.changed();return true;});
 ipcMain.handle('remove',(_,id)=>{const result=libraryState.remove(id);if(result)automaticBackups.changed();return result;});
 ipcMain.handle('export',async()=>{const r=await dialog.showSaveDialog({defaultPath:'Sonically-backup.json',filters:[{name:'Sonically backup',extensions:['json']}]});if(!r.canceled){fs.writeFileSync(r.filePath,JSON.stringify({version:3,spotifyRecordings:JSON.parse(db.prepare("SELECT value FROM settings WHERE key='spotify-recordings'").get()?.value||'{}'),songNotes:JSON.parse(db.prepare("SELECT value FROM settings WHERE key='song-notes'").get()?.value||'[]'),lyricVersions:JSON.parse(db.prepare("SELECT value FROM settings WHERE key='lyric-versions'").get()?.value||'{}'),lyricNotes:JSON.parse(db.prepare("SELECT value FROM settings WHERE key='lyric-notes'").get()?.value||'[]'),queue:libraryState.read(),albums:db.prepare('SELECT id,data FROM albums WHERE id NOT IN (SELECT album_id FROM album_trash)').all().map(r=>({...JSON.parse(r.data),id:Number(r.id)})),songs:db.prepare('SELECT id,data FROM songs').all().map(r=>({...JSON.parse(r.data),id:Number(r.id)}))},null,2));return true;}return false;});
 ipcMain.handle('csv',async()=>{const r=await dialog.showSaveDialog({defaultPath:'Sonically.csv',filters:[{name:'Excel-compatible CSV',extensions:['csv']}]});if(r.canceled)return false;const quote=v=>'"'+String(v??'').replaceAll('"','""')+'"';const rows=[['Album','Artist','Release','Score','Song quality','Cohesion','Standouts','Replay value','Artistic impact','Favorite tracks','Personal connection (unweighted)','Genre','Relistened','Last listened','Notes','Track notes','Song scores (unweighted)','Lyric annotations','Listening date','Listening memory','Listening context','Listening format','Status','Listening journal']];const songs=db.prepare('SELECT data FROM songs').all().map(r=>JSON.parse(r.data));for(const r of db.prepare('SELECT id,data FROM albums WHERE id NOT IN (SELECT album_id FROM album_trash)').all()){const x={...JSON.parse(r.data),id:r.id};rows.push([x.album,x.artist,x.year,x.score,...x.ratings,require('./album-favorites.js').titles(x,songs).join('; '),x.personalConnection,x.genre,x.relistened?'Yes':'No',x.lastListenedOn||'',require('./review-format.js').plainText(x.notes,x.notesFormat),Object.entries(x.trackNotes||{}).map(([key,note])=>((x.tracks||[]).find(t=>require('./album-favorites.js').songKey(t.title)===key)?.title||key)+': '+note).join('\n\n'),Object.entries(x.trackRatings||{}).map(([key,value])=>((x.tracks||[]).find(t=>require('./album-favorites.js').songKey(t.title)===key)?.title||key)+': '+value+' / 10').join('\n'),[...new Set([...JSON.parse(db.prepare("SELECT value FROM settings WHERE key='lyric-notes'").get()?.value||'[]').filter(n=>require('./album-favorites.js').songKey(n.artist)===require('./album-favorites.js').songKey(x.artist)&&(x.tracks||[]).some(t=>require('./album-favorites.js').songKey(t.title)===require('./album-favorites.js').songKey(n.title))).map(n=>n.title+': “'+n.quote+'” — '+n.note),...Object.entries(x.trackAnnotations||{}).flatMap(([key,entries])=>entries.map(e=>((x.tracks||[]).find(t=>require('./album-favorites.js').songKey(t.title)===key)?.title||key)+': “'+e.quote+'” — '+e.note))])].join('\n\n'),x.listenedOn,x.memory,x.weedStatus==='high'?'Enhanced listening experience':'Default',({record:'Record',cd:'CD',streaming:'Streaming'})[x.listeningFormat]||'',ratingModel.status(x),(x.journal||[]).map(e=>e.date+' | '+(e.title||'Listening notes')+' | '+e.text).join('\n\n')]);}fs.writeFileSync(r.filePath,'\uFEFF'+rows.map(r=>r.map(quote).join(',')).join('\r\n'));return true;});
 function open(){const w=new BrowserWindow({width:1320,height:880,minWidth:850,minHeight:650,backgroundColor:'#121410',title:edition.name,icon:path.join(__dirname,'assets/musicbook-icon.png'),webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,spellcheck:true,scrollBounce:process.platform==='darwin'}});w.webContents.on('context-menu',(_,p)=>{if(!p.isEditable){if(p.selectionText)Menu.buildFromTemplate([{role:'copy'},{role:'selectAll'}]).popup({window:w});return;}const items=(p.dictionarySuggestions||[]).slice(0,6).map(word=>({label:word,click:()=>w.webContents.replaceMisspelling(word)}));if(p.misspelledWord)items.push({label:'Add to dictionary',click:()=>w.webContents.session.addWordToSpellCheckerDictionary(p.misspelledWord)});if(items.length)items.push({type:'separator'});items.push({role:'undo'},{role:'redo'},{type:'separator'},{role:'cut'},{role:'copy'},{role:'paste'},{role:'selectAll'});Menu.buildFromTemplate(items).popup({window:w});});w.webContents.setWindowOpenHandler(()=>({action:'deny'}));w.webContents.on('will-navigate',e=>e.preventDefault());w.loadFile(path.join(__dirname,'index.html'));}open();if(process.argv.includes('--sync-metadata'))runSync().catch(e=>{syncState.running=false;syncState.failed.push({album:'Sync',reason:e.message});persistSync();});app.on('activate',()=>{if(!BrowserWindow.getAllWindows().length)open();});
});app.on('window-all-closed',()=>{if(process.platform!=='darwin'||process.env.SONICALLY_SOCIAL_PREVIEW==='1')app.quit();});
