const {normalize}=require('./genres.js');
function pending(db){return db.prepare('SELECT id,data FROM albums').all().filter(r=>{const a=JSON.parse(r.data);return a.genre!==normalize(a.genre);});}
function normalizeAll(db){db.exec('BEGIN IMMEDIATE');try{const rows=pending(db),write=db.prepare("UPDATE albums SET data=json_set(data,'$.genre',?) WHERE id=?");for(const r of rows)write.run(normalize(JSON.parse(r.data).genre),r.id);db.exec('COMMIT');return rows.length;}catch(e){db.exec('ROLLBACK');throw e;}}
module.exports={pending,normalizeAll};
