const {randomUUID}=require('node:crypto');
const norm=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const identity=t=>norm(t.artist)+'|'+norm(t.title);
function target(t){if(!t||typeof t.title!=='string'||!t.title.trim()||typeof t.artist!=='string'||!t.artist.trim()||t.title.length+t.artist.length>600)throw Error('Choose a song with a title and artist.');return {title:t.title.trim(),artist:t.artist.trim(),album:typeof t.album==='string'?t.album.slice(0,500):'',duration:Number.isFinite(t.duration)&&t.duration>0?t.duration:0};}
function validateNotes(rows){if(!Array.isArray(rows)||rows.length>50000||rows.some(r=>!r||!r.id||typeof r.id!=='string'||r.id.length>100||!r.quote||typeof r.quote!=='string'||r.quote.length>1000||typeof r.note!=='string'||r.note.length>5000||!r.title||typeof r.title!=='string'||!r.artist||typeof r.artist!=='string'||r.title.length+r.artist.length>600))throw Error('The lyric notes are invalid.');return rows;}
module.exports=function({db,fetchImpl=fetch,cachePath=null,changed=()=>{}}){
 const loader=require('./lyric-loader.cjs')({fetchImpl,cachePath});
 const read=()=>JSON.parse(db.prepare("SELECT value FROM settings WHERE key='lyric-notes'").get()?.value||'[]');
 const write=rows=>db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES (?,?)').run('lyric-notes',JSON.stringify(validateNotes(rows)));
 // Preserve excerpts made with the earlier album-only editor.
 if(!db.prepare("SELECT value FROM settings WHERE key='lyric-notes-migrated'").get()){
  const rows=read();for(const row of db.prepare('SELECT data FROM albums').all()){const a=JSON.parse(row.data);for(const [key,entries]of Object.entries(a.trackAnnotations||{})){const song=(a.tracks||[]).find(t=>norm(t.title)===key||require('./album-favorites.js').songKey(t.title)===key);if(!song)continue;for(const e of entries)if(!rows.some(r=>r.id===e.id&&identity(r)===identity({title:song.title,artist:a.artist})))rows.push({...e,title:song.title,artist:a.artist});}}
  write(rows);db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES (?,?)').run('lyric-notes-migrated','1');
 }
 const preferenceKey=t=>identity(t)+'|'+norm(t.album);
 const preferences=()=>JSON.parse(db.prepare("SELECT value FROM settings WHERE key='lyric-versions'").get()?.value||'{}');
 const shape=r=>{const timings=require('./lyric-timing.js').parse(r.syncedLyrics);return {id:r.id,title:r.trackName,artist:r.artistName,album:r.albumName||'',duration:Number.isFinite(r.duration)?r.duration*1000:0,instrumental:!!r.instrumental,timings,lines:timings.length?timings.map(r=>r.text):String(r.plainLyrics||'').slice(0,100000).split(/\r?\n/)};};
 async function resolve(t){t=target(t);const id=preferences()[preferenceKey(t)];let records=[];if(id){try{const r=await loader.byId(id);if(r)records=[shape(r)];}catch{}}if(!records.length)records=(await loader.load(t)).map(shape);
 const score=r=>(norm(r.title)===norm(t.title)?100:0)+(norm(r.artist)===norm(t.artist)?80:0)+(t.album&&norm(r.album)===norm(t.album)?60:0)+(r.lines.some(l=>l.trim())?10:0)+(t.duration&&r.duration&&Math.abs(t.duration-r.duration)<=2000?100:0)+(r.timings.length&&norm(r.title)===norm(t.title)&&norm(r.artist)===norm(t.artist)&&(!t.duration||!r.duration||Math.abs(t.duration-r.duration)<=5000)?200:0);
 records=[...records].sort((a,b)=>score(b)-score(a));return {records,selectedId:records.find(r=>r.id===id)?.id??records[0]?.id,saved:records.some(r=>r.id===id)};}
 async function selectVersion(t,id,query=t){t=target(t);if(!Number.isSafeInteger(id)||id<1)throw Error('Choose a valid lyrics version.');const records=await lookup(query);if(!records.some(r=>r.id===id))throw Error('Refresh the lyrics versions and choose again.');const values=preferences();values[preferenceKey(t)]=id;db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES (?,?)').run('lyric-versions',JSON.stringify(values));changed();return true;}
 async function lookup(t){return (await loader.load(target(t),{searchOnly:true})).map(shape);}
 function notes(t){t=target(t);return read().filter(r=>identity(r)===identity(t));}
 function save(t,input){t=target(t);const row={...t,id:input?.id||randomUUID(),quote:input?.quote,note:input?.note||''};validateNotes([row]);const rows=read(),i=rows.findIndex(r=>r.id===row.id&&identity(r)===identity(t));if(i<0)rows.push(row);else rows[i]=row;write(rows);changed();return notes(t);}
 function remove(t,id){t=target(t);write(read().filter(r=>!(r.id===id&&identity(r)===identity(t))));changed();return notes(t);}
 return {lookup,resolve,selectVersion,notes,save,remove};
};module.exports.validateNotes=validateNotes;
