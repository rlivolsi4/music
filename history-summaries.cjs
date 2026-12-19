const path=require('node:path'),{Worker}=require('node:worker_threads');
module.exports=function({database,workerFile=path.join(__dirname,'history-summary-worker.cjs')}){
 let worker=null,sequence=0,disposed=false;const pending=new Map(),flights=new Map();
 function rejectAll(error){for(const {reject}of pending.values())reject(error);pending.clear();flights.clear();}
 function start(){if(worker)return worker;const current=new Worker(workerFile,{workerData:{database}});worker=current;
  current.on('message',message=>{const task=pending.get(message.id);if(!task)return;pending.delete(message.id);if(message.error)task.reject(Error(message.error));else task.resolve(message.value);});
  current.once('error',error=>{if(worker===current){worker=null;rejectAll(error);}});current.once('exit',()=>{if(worker===current){worker=null;rejectAll(Error('Listening history stopped loading. Please try again.'));}});current.unref();return current;
 }
 return {review(tracks){
  if(disposed)return Promise.reject(Error('Sonically is closing.'))
  return new Promise((resolve,reject)=>{
   const id=++sequence
   try{const current=start();pending.set(id,{resolve,reject});current.postMessage({id,tracks})}
   catch(e){pending.delete(id);reject(e)}
  })
 },summary(year='all'){if(disposed)return Promise.reject(Error('Sonically is closing.'));if(year!=='all'&&year!=='week'&&!/^\d{4}$/.test(String(year)))return Promise.reject(Error('Choose a valid year.'));const key=String(year);if(flights.has(key))return flights.get(key);const id=++sequence;let promise;promise=new Promise((resolve,reject)=>{try{const current=start();pending.set(id,{resolve,reject});current.postMessage({id,year});}catch(e){pending.delete(id);reject(e);}}).finally(()=>{if(flights.get(key)===promise)flights.delete(key);});flights.set(key,promise);return promise;},invalidate(){flights.clear();},dispose(){disposed=true;rejectAll(Error('Sonically is closing.'));const current=worker;worker=null;if(current)current.terminate();}};
};
