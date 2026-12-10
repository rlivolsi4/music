const fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto');
// VACUUM INTO makes a consistent, complete SQLite snapshot, including artwork,
// songs, listening queue and recoverable removals. Never copy a live database file.
module.exports=function({db,directory,DatabaseSync,now=Date.now,setTimer=setTimeout,clearTimer=clearTimeout,interval=15*60*1000,debounce=3000,keep=14}){
 let dirty=false,timer=null,error=null,lastBackup=null;
 const pattern=/^musicbook-auto-\d{4}-\d{2}-\d{2}T[\d-]+Z-[a-f0-9-]+\.sqlite$/;
 function files(){return fs.existsSync(directory)?fs.readdirSync(directory).filter(n=>pattern.test(n)).sort().reverse():[];}
 function localDay(time){const d=new Date(time);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
 function refreshLatest(){const name=files()[0];lastBackup=name?fs.statSync(path.join(directory,name)).mtimeMs:null;}
 function schedule(delay){if(timer)clearTimer(timer);timer=setTimer(()=>{timer=null;if(dirty)write();},delay);timer?.unref?.();}
 function write(){let temporary;
  try{fs.mkdirSync(directory,{recursive:true});const stamp=new Date(now()).toISOString().replace(/:/g,'-').replace(/\./g,'-');const target=path.join(directory,`musicbook-auto-${stamp}-${randomUUID()}.sqlite`);temporary=target+'.partial';
   db.prepare('VACUUM INTO ?').run(temporary);
   const copy=new DatabaseSync(temporary,{readOnly:true});try{const result=copy.prepare('PRAGMA quick_check').all();if(result.length!==1||Object.values(result[0])[0]!=='ok')throw Error('Backup integrity check failed.');}finally{copy.close();}
   fs.renameSync(temporary,target);temporary=null;fs.utimesSync(target,new Date(now()),new Date(now()));lastBackup=now();dirty=false;error=null;
   // Prune only completed snapshots created by this feature, after a good copy exists.
   for(const name of files().slice(keep))try{fs.unlinkSync(path.join(directory,name));}catch{}
   return target;
  }catch(e){error=e.message;if(temporary)try{fs.unlinkSync(temporary);}catch{}dirty=true;schedule(60000);console.warn('MusicBook automatic backup:',e.message);return null;}
 }
 return {
  initialize(){try{refreshLatest();if(lastBackup===null||localDay(lastBackup)!==localDay(now()))return write();}catch(e){error=e.message;dirty=true;schedule(60000);}return null;},
  changed(){dirty=true;schedule(Math.max(debounce,interval-(now()-(lastBackup??0))));},
  flush(){if(timer){clearTimer(timer);timer=null;}return dirty?write():null;},
  status(){return {lastBackup:lastBackup===null?null:new Date(lastBackup).toISOString(),error,directory,retained:keep};},
  stop(){if(timer)clearTimer(timer);timer=null;}
 };
};
