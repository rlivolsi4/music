// Scores and derived rated/unrated state change; category ratings, notes and historical journal entries stay intact.
const model=require('./rating-model.js');
function pending(db){
 // Keep embedded artwork out of the JS heap during startup checks.
 const rows=db.prepare("SELECT id, data -> '$.ratings' AS ratings, data -> '$.score' AS score, data -> '$.status' AS status FROM albums").all();
 const full=db.prepare('SELECT id,data FROM albums WHERE id=?');
 return rows.filter(row=>{
  const a={};
  for(const key of ['ratings', 'score', 'status'])if(row[key]!==null)a[key]=JSON.parse(row[key]);
  return a.score!==model.albumScore(a)||a.status!==model.status(a);
 }).map(row=>full.get(row.id));
}
function recalculate(db){db.exec('BEGIN IMMEDIATE');try{const rows=pending(db),update=db.prepare("UPDATE albums SET data=json_set(data,'$.score',json(?),'$.status',?) WHERE id=?");for(const row of rows){const score=model.albumScore(JSON.parse(row.data));update.run(JSON.stringify(score),model.status(JSON.parse(row.data)),row.id);}db.exec('COMMIT');return rows.length;}catch(e){db.exec('ROLLBACK');throw e;}}
module.exports={pending,recalculate};
