// Aggregate history off the main process; this connection cannot write user data.
const {parentPort,workerData}=require('node:worker_threads'),{DatabaseSync}=require('node:sqlite');
const db=new DatabaseSync(workerData.database,{readOnly:true});db.exec('PRAGMA busy_timeout=5000');
const history=require('./spotify-history.cjs')(db,{readOnly:true});
parentPort.on('message',({id,year,tracks})=>{try{parentPort.postMessage({id,value:tracks?require('./recording-review.cjs')(db,tracks):history.summary(year)});}catch(e){parentPort.postMessage({id,error:e.message});}});
