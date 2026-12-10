// Small database operations shared by IPC and isolated database checks.
module.exports=function(db){
 db.exec('CREATE TABLE IF NOT EXISTS album_trash (album_id INTEGER PRIMARY KEY, removed_at TEXT NOT NULL)');
 const live=id=>!!db.prepare('SELECT id FROM albums WHERE id=? AND id NOT IN (SELECT album_id FROM album_trash)').get(id);
 function read(){let value={};try{value=JSON.parse(db.prepare("SELECT value FROM settings WHERE key='listening-queue'").get()?.value||'{}')}catch{}return {current:live(Number(value.current)||0)?Number(value.current):null,next:[...new Set((Array.isArray(value.next)?value.next:[]).map(Number))].filter(id=>id!==Number(value.current)&&live(id))};}
 function write(value){db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES (?,?)').run('listening-queue',JSON.stringify(value));return value;}
 return {read,
  reorder(ids){const q=read();if(!Array.isArray(ids)||ids.length!==q.next.length||new Set(ids).size!==ids.length||ids.some(id=>!Number.isSafeInteger(id)||!q.next.includes(id)))throw Error('Your queue changed. Try reordering it again.');return write({...q,next:ids});},
  note(id,text,entryId){id=Number(id);if(typeof text!=='string'||!text.trim()||text.length>10000)throw Error('Write a note of up to 10,000 characters.');if(typeof entryId!=='string'||! /^[a-f0-9-]{36}$/i.test(entryId))throw Error('Invalid listening note.');db.exec('BEGIN IMMEDIATE');try{if(!live(id))throw Error('That album is no longer in your collection.');const data=JSON.parse(db.prepare('SELECT data FROM albums WHERE id=?').get(id).data),journal=data.journal||[],existing=journal.find(e=>e.id===entryId);if(existing&&existing.text!==text.trim())throw Error('That note changed. Try saving it again.');if(!existing){const now=new Date(),date=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');data.journal=[...journal,{id:entryId,date,createdAt:now.toISOString(),title:'Listening notes',text:text.trim(),status:require('./rating-model.js').status(data),ratings:[...(data.ratings||[])],weedStatus:data.weedStatus||''}];db.prepare('UPDATE albums SET data=? WHERE id=?').run(JSON.stringify(data),id);}db.exec('COMMIT');return {...data,id};}catch(e){db.exec('ROLLBACK');throw e;}},
  favorite(id,key,value){id=Number(id);if(!live(id))throw Error('That album is no longer in your collection.');if(typeof key!=='string'||!key||key.length>500||typeof value!=='boolean')throw Error('Invalid album favorite.');const data=JSON.parse(db.prepare('SELECT data FROM albums WHERE id=?').get(id).data);data.albumFavoriteOverrides={...(data.albumFavoriteOverrides||{}),[key]:value};db.prepare('UPDATE albums SET data=? WHERE id=?').run(JSON.stringify(data),id);return data.albumFavoriteOverrides;},
  change(id,action){id=Number(id);if(!live(id))throw Error('That album is no longer in your collection.');const q=read(),index=q.next.indexOf(id);
   if(action==='up'||action==='down'){const target=index+(action==='up'?-1:1);if(index>=0&&target>=0&&target<q.next.length)[q.next[index],q.next[target]]=[q.next[target],q.next[index]];}
   else if(['next','current','clear'].includes(action)){q.next=q.next.filter(x=>x!==id);if(q.current===id)q.current=null;if(action==='next')q.next.push(id);if(action==='current')q.current=id;}
   else throw Error('Unknown listening action.');return write(q);
  },
  remove(id){id=Number(id);if(!live(id))return false;db.prepare('INSERT INTO album_trash(album_id,removed_at) VALUES (?,?)').run(id,new Date().toISOString());return true;},
  restore(id){return Number(db.prepare('DELETE FROM album_trash WHERE album_id=?').run(Number(id)).changes)>0;}
 };
};
