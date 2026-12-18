const {normalize}=require('./genres.js');
function pending(db){
 // Keep embedded artwork out of the JS heap during startup checks.
 const rows=db.prepare("SELECT id, data -> '$.genre' AS genre FROM albums").all();
 const full=db.prepare('SELECT id,data FROM albums WHERE id=?');
 return rows.filter(row=>{
  const a={};
  for(const key of ['genre'])if(row[key]!==null)a[key]=JSON.parse(row[key]);
  return a.genre!==normalize(a.genre);
 }).map(row=>full.get(row.id));
}
function normalizeAll(db){db.exec('BEGIN IMMEDIATE');try{const rows=pending(db),write=db.prepare("UPDATE albums SET data=json_set(data,'$.genre',?) WHERE id=?");for(const r of rows)write.run(normalize(JSON.parse(r.data).genre),r.id);db.exec('COMMIT');return rows.length;}catch(e){db.exec('ROLLBACK');throw e;}}
module.exports={pending,normalizeAll};
