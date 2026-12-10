const {parentPort,workerData}=require('node:worker_threads'),{DatabaseSync}=require('node:sqlite');
const db=new DatabaseSync(workerData.database);db.exec('PRAGMA busy_timeout=5000');
try{const history=require('./spotify-history.cjs')(db),value=history.importFiles(workerData.files,value=>parentPort.postMessage({type:'progress',value}));db.close();parentPort.postMessage({type:'done',value});}catch(error){db.close();parentPort.postMessage({type:'error',message:error.message});}
