const fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto');
// Read and validate before touching the live database. Replacing table contents
// in one transaction also keeps existing SQLite connections and backup jobs safe.
module.exports=function({db,DatabaseSync,validate,directory}){
 const decode=row=>typeof row?.data==='string'?{...JSON.parse(row.data),id:row.id}:row;
 function prepare(file){
  if(fs.statSync(file).size>512*1024*1024)throw Error('This backup is too large (maximum 512 MB).');
  let source;
  if(path.extname(file).toLowerCase()==='.sqlite'){
   const copy=new DatabaseSync(file,{readOnly:true});try{
    if(Object.values(copy.prepare('PRAGMA quick_check').get())[0]!=='ok')throw Error('The backup did not pass its integrity check.');
    const tables=new Set(copy.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r=>r.name));
    if(!['albums','songs','settings'].every(t=>tables.has(t)))throw Error('Choose a Sonically library backup, not a Spotify history database.');
    source={version:3,spotifyRecordings:JSON.parse(copy.prepare("SELECT value FROM settings WHERE key='spotify-recordings'").get()?.value||'{}'),songNotes:JSON.parse(copy.prepare("SELECT value FROM settings WHERE key='song-notes'").get()?.value||'[]'),lyricVersions:JSON.parse(copy.prepare("SELECT value FROM settings WHERE key='lyric-versions'").get()?.value||'{}'),lyricNotes:JSON.parse(copy.prepare("SELECT value FROM settings WHERE key='lyric-notes'").get()?.value||'[]'),albums:copy.prepare('SELECT id,data FROM albums').all(),songs:copy.prepare('SELECT id,data FROM songs').all(),trash:tables.has('album_trash')?copy.prepare('SELECT album_id,removed_at FROM album_trash').all():[],queue:JSON.parse(copy.prepare("SELECT value FROM settings WHERE key='listening-queue'").get()?.value||'{}')};
   }finally{copy.close();}
  }else source=JSON.parse(fs.readFileSync(file,'utf8'));
  if(!source||![2,3].includes(source.version)||!Array.isArray(source.albums)||!Array.isArray(source.songs))throw Error('This file is not a supported Sonically backup.');
  const ids=new Set(),songIds=new Set();
  const albums=source.albums.map(row=>{const item=decode(row);if(!item||!Number.isSafeInteger(item.id)||item.id<1||ids.has(item.id))throw Error('Backup album IDs are invalid or repeated.');ids.add(item.id);
   for(const name of ['notes','genre','memory','listenedOn','coverData'])if(item[name]!=null&&typeof item[name]!=='string')throw Error('The backup contains invalid album text.');
   if(item.tracks!=null&&(!Array.isArray(item.tracks)||item.tracks.some(t=>!t||typeof t.title!=='string'||t.artist!=null&&typeof t.artist!=='string'||t.duration!=null&&(typeof t.duration!=='number'||!Number.isFinite(t.duration)||t.duration<0))))throw Error('The backup contains an invalid tracklist.');
   if(item.albumFavoriteOverrides!=null&&(!item.albumFavoriteOverrides||Array.isArray(item.albumFavoriteOverrides)||typeof item.albumFavoriteOverrides!=='object'||Object.values(item.albumFavoriteOverrides).some(v=>typeof v!=='boolean')))throw Error('The backup contains invalid album favorites.');
   if(item.journal?.some(e=>e.title!=null&&typeof e.title!=='string'))throw Error('The backup contains invalid journal text.');
   return validate(item);});
  const songs=source.songs.map(row=>{const item=decode(row);if(!item||!Number.isSafeInteger(item.id)||item.id<1||songIds.has(item.id)||typeof item.title!=='string'||!item.title.trim()||typeof item.artist!=='string'||!item.artist.trim()||!['favorite','alltime','honorable'].includes(item.tier))throw Error('The backup contains an invalid song.');songIds.add(item.id);if(item.albumId!=null&&!ids.has(Number(item.albumId)))throw Error('A backup song links to a missing album.');return item;});
  const trash=source.trash||[];if(!Array.isArray(trash)||trash.some(r=>!ids.has(r.album_id)||typeof r.removed_at!=='string')||new Set(trash.map(r=>r.album_id)).size!==trash.length)throw Error('The backup contains invalid removed albums.');
  const removed=new Set(trash.map(r=>r.album_id)),live=id=>ids.has(id)&&!removed.has(id),q=source.queue||{};
  if(q.current!=null&&!live(q.current)||q.next!==undefined&&(!Array.isArray(q.next)||q.next.some(id=>!live(id))||new Set(q.next).size!==q.next.length||q.next.includes(q.current)))throw Error('The backup contains an invalid listening queue.');
  const lyricNotes=require('./lyrics.cjs').validateNotes(source.lyricNotes||[]);const lyricVersions=source.lyricVersions||{};if(typeof lyricVersions!=='object'||Array.isArray(lyricVersions)||Object.keys(lyricVersions).length>50000||Object.entries(lyricVersions).some(([k,v])=>k.length>1500||!Number.isSafeInteger(v)||v<1))throw Error('The saved lyrics versions are invalid.');const songNotes=require('./song-notes.cjs').validate(source.songNotes||[]);const spotifyRecordings=require('./spotify-recordings.cjs').validate(source.spotifyRecordings||{});return {spotifyRecordings,songNotes,lyricVersions,lyricNotes,albums,songs,trash,queue:{current:q.current??null,next:q.next||[]},count:albums.length-trash.length};
 }
 function apply(data){
  fs.mkdirSync(directory,{recursive:true});const safety=path.join(directory,'before-restore-'+Date.now()+'-'+randomUUID()+'.sqlite');
  db.prepare('VACUUM INTO ?').run(safety);
  db.exec('BEGIN IMMEDIATE');try{
   db.exec('DELETE FROM album_trash; DELETE FROM albums; DELETE FROM songs;');
   const album=db.prepare('INSERT INTO albums(id,data) VALUES (?,?)'),song=db.prepare('INSERT INTO songs(id,data) VALUES (?,?)');
   for(const a of data.albums)album.run(a.id,JSON.stringify(a));for(const s of data.songs)song.run(s.id,JSON.stringify(s));
   for(const r of data.trash)db.prepare('INSERT INTO album_trash(album_id,removed_at) VALUES (?,?)').run(r.album_id,r.removed_at);
   db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES (?,?)').run('listening-queue',JSON.stringify(data.queue));
   db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES (?,?)').run('spotify-recordings',JSON.stringify(data.spotifyRecordings||{}));db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES (?,?)').run('song-notes',JSON.stringify(data.songNotes||[]));db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES (?,?)').run('lyric-versions',JSON.stringify(data.lyricVersions||{}));db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES (?,?)').run('lyric-notes',JSON.stringify(data.lyricNotes||[]));db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES (?,?)').run('lyric-notes-migrated','1');db.exec("DELETE FROM settings WHERE key='metadata-sync-state'");db.exec('COMMIT');
  }catch(e){db.exec('ROLLBACK');throw e;}
  return {albums:data.count,songs:data.songs.length,safety};
 }
 return {prepare,apply};
};
