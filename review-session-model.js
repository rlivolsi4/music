// Review drafts save before a selection changes. Failures retain the current draft.
(function(root){
 function create({load,save,changed=()=>{},saved=()=>{}}){
  let target=null,snapshot=null,draft={notes:'',rating:null},loading=false,flight=null,error='',transition=false;
  const dirty=()=>!!snapshot&&(draft.notes!==snapshot.notes||(target.scope==='song'&&draft.rating!==snapshot.rating));
  const state=()=>({target,snapshot:snapshot&&{...snapshot},draft:{...draft},dirty:dirty(),loading,saving:!!flight,error,transition});
  const emit=()=>changed(state());
  function edit(value){if(!snapshot||loading||transition)return;draft={...draft,...value};error='';emit();}
  async function flush(){if(flight)return flight;if(!dirty())return true;
   flight=Promise.resolve().then(async()=>{while(dirty()){
    if(typeof draft.notes!=='string'||draft.notes.length>(target.scope==='song'?10000:200000)||target.scope==='song'&&!(draft.rating===null||typeof draft.rating==='number'&&Number.isFinite(draft.rating)&&draft.rating>=0&&draft.rating<=10))throw Error('Use a score from 0 to 10 and keep song notes under 10,000 characters.');
    const selected=target,value={...draft},expected={...snapshot};const result=await save(selected,value,expected);snapshot={...result};saved(selected,result);error='';emit();
   }return true;});emit();
   try{return await flight;}catch(e){error=e.message||String(e);throw e;}finally{flight=null;emit();}
  }
  async function select(next){if(transition)return false;transition=true;emit();try{await flush();loading=true;emit();const value=await load(next);target={...next};snapshot={...value};draft={notes:value.notes||'',rating:value.rating??null};error='';return true;}catch(e){error=e.message||String(e);throw e;}finally{loading=false;transition=false;emit();}}
  function discard(){if(flight||loading||transition)return;draft={notes:snapshot?.notes||'',rating:snapshot?.rating??null};error='';emit();}
  return {state,edit,flush,select,discard};
 }
 if(typeof module==='object'&&module.exports)module.exports={create};else root.reviewSessionModel={create};
})(typeof window==='object'?window:globalThis);
