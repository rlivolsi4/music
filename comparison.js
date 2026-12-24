// Read-only comparisons use the same saved values and weights as the album sheets.
(()=>{
 const $=s=>document.querySelector(s),dialog=$('#compare-dialog'),left=$('#compare-left'),right=$('#compare-right');
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
 const rating=(a,i)=>a?.ratings?.[i]!=null&&Number.isFinite(Number(a.ratings[i]))?Number(a.ratings[i]):null;
 function formattedReview(album){const p=el('p');window.musicReviewFormat.render(p,album.notes?.trim()||'No review yet.',album.notesFormat);return p;}
 let reviews=false;
 function identity(a,root){
  root.replaceChildren();
  if(!a)return;
  const sleeve=artwork(a),score=el('span','duo-score',a.score==null?'Unrated':a.score.toFixed(2));
  sleeve.append(score);
  root.append(sleeve,el('h3','',a.album),el('p','',[a.artist,a.year].filter(Boolean).join(' · ')));
 }
 function value(v,other){
  const cell=el('td',v!=null&&other!=null&&v>other?'higher':'');
  const bar=el('span','duo-bar'),fill=el('i');
  fill.style.width=Math.max(0,Math.min(100,(v??0)*10))+'%';
  bar.append(fill);bar.setAttribute('aria-hidden','true');
  cell.append(el('span','',v==null?'—':v.toFixed(1)),bar);
  return cell;
 }
 function render(){
  const a=albums.find(x=>x.id===Number(left.value)),b=albums.find(x=>x.id===Number(right.value));
  const root=$('#duo-body');
  root.replaceChildren();
  identity(a,$('#duo-a'));identity(b,$('#duo-b'));
  for(const picker of [left,right]){
   const other=picker===left?right:left;
   for(const option of picker.options)option.disabled=option.value===other.value;
  }
  if(!a||!b){root.textContent='Add a second album to compare records.';return}
  if(reviews){
   const pair=el('div','duo-notes');
   for(const album of [a,b])pair.append(formattedReview(album));
   root.append(pair);
   return;
  }
  const gap=a.score==null||b.score==null?null:Math.abs(a.score-b.score);
  const difference=el('p','duo-gap',gap==null?'Rate both records to compare overall scores':gap<.005?'Same overall rating':gap.toFixed(2)+' points apart');
  difference.setAttribute('role','status');
  const table=el('table','duo-table');
  table.setAttribute('aria-label',a.album+' and '+b.album+' ratings out of ten');
  const header=table.createTHead().insertRow();
  for(const title of [a.album,'Category',b.album]){
   const th=el('th');th.scope='col';th.append(el('span','duo-hidden',title));header.append(th);
  }
  const body=table.createTBody();
  function line(name,weight,x,y){
   const row=body.insertRow(),heading=el('th','',name);
   heading.scope='row';heading.append(el('small','',weight));
   row.append(value(x,y),heading,value(y,x));
  }
  labels.forEach((name,i)=>line(i===0?'Song quality':name,Math.round(weights[i]*100)+'%',rating(a,i),rating(b,i)));
  if(a.personalConnection!=null||b.personalConnection!=null)line('Connection','Unweighted',a.personalConnection,b.personalConnection);
  root.append(difference,table);
 }
 function switchView(show){
  reviews=show;
  $('#duo-scores').setAttribute('aria-pressed',String(!show));
  $('#duo-reviews').setAttribute('aria-pressed',String(show));
  render();$('#compare-content').scrollTop=0;
 }
 $('#duo-scores').onclick=()=>switchView(false);
 $('#duo-reviews').onclick=()=>switchView(true);
 function launch(id,other){const previous=[left.value,right.value];const sorted=[...albums].sort((a,b)=>a.album.localeCompare(b.album));for(const select of [left,right])select.replaceChildren(...sorted.map(a=>new Option(a.album+' — '+a.artist,String(a.id))));left.value=String(id??previous[0]);if(!left.value)left.value=String(sorted[0]?.id||'');right.value=String(other??previous[1]);if(!right.value||right.value===left.value)right.value=String(sorted.find(a=>String(a.id)!==left.value)?.id||'');switchView(false);dialog.showModal();$('#compare-content').scrollTop=0;}
 cabinet.onCompare=launch;$('#compare-current').onclick=()=>launch(editing);$('#compare-close').onclick=()=>dialog.close();left.onchange=right.onchange=render;
})();
