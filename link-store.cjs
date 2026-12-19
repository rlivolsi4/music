const {DatabaseSync}=require('node:sqlite')
const {canonical}=require('./album-memory.js')
const key=t=>JSON.stringify([t.id,t.catalogAlbumId,t.album,t.artist,t.count])
function create(file){
 const db=new DatabaseSync(file)
 db.exec('PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS destinations(record TEXT,service TEXT,url TEXT,PRIMARY KEY(record,service))')
 const put=db.prepare('INSERT OR REPLACE INTO destinations VALUES (?,?,?)')
 const all=db.prepare('SELECT record,service,url FROM destinations')
 function save(record,urls){
  for(const service of ['spotify','apple','amazon']){
   const url=canonical(service,urls?.[service])
   if(url)put.run(record,service,url)
  }
 }
 return {save,rows:()=>all.all(),close:()=>db.close()}
}
module.exports={key,create}
