(()=>{
 const $=s=>document.querySelector(s),num=n=>Math.round(n).toLocaleString(),hours=ms=>num(ms/3600000),norm=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');let request=0;const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
 reducedMotion.addEventListener('change',e=>{if(e.matches)document.querySelectorAll('.history-bar,.history-bar-value').forEach(bar=>bar.getAnimations().forEach(a=>a.cancel()));});
 const quantity=(n,word)=>num(n)+' '+word+(n===1?'':'s');
 const fileSize=bytes=>bytes<1024*1024?Math.max(1,Math.ceil(bytes/1024)).toLocaleString()+' KB':(bytes/1024/1024).toLocaleString(undefined,{maximumFractionDigits:1})+' MB';
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
 function albumMatch(row){return albums.find(a=>norm(a.album)===norm(row.album)&&norm(a.artist)===norm(row.artist));}
 function ranking(title,rows,kind,byPlays=false){const section=el('section','history-ranking'),head=el('div','history-section-heading');head.append(el('h2','',title),el('span','',byPlays?'Plays':'Listening time'));section.append(head);if(!rows.length)section.append(el('p','history-empty','No listening in this period.'));for(const [i,r] of rows.entries()){const match=kind==='albums'?albumMatch(r):null,item=el(match?'button':'div','history-rank-row');if(match){item.type='button';item.title='Open '+match.album;item.onclick=()=>open(match);}item.append(el('span','history-position',String(i+1).padStart(2,'0')));if(kind==='albums'){if(match)item.append(artwork(match));else item.append(el('span','history-record','◎'));}const copy=el('div','history-rank-copy');copy.append(el('strong','',kind==='artists'?r.artist:kind==='albums'?r.album||'Unknown album':r.title),el('small','',kind==='artists'?quantity(r.plays,'play'):r.artist));const meter=el('span','history-rank-meter');meter.style.setProperty('--fill',(r.ms/(rows[0]?.ms||1)*100)+'%');if(!byPlays)copy.append(meter);const time=el('span','history-time',byPlays?num(r.plays):r.ms<3600000?num(r.ms/60000)+'m':(r.ms/3600000).toLocaleString(undefined,{maximumFractionDigits:1})+'h');item.append(copy,time);section.append(item);}return section;}
 async function load(entering=false){const token=++request,ready=window.musicLoading.begin($('#history-content'));$('#history-message').textContent='Gathering your listening history…';try{let year=$('#latest-week').getAttribute('aria-pressed')==='true'?'week':$('#history-year').value||'all',data=await window.music.historySummary(year);
 if(token!==request)return;
 if(year==='all'&&data.years.length===1){year=String(data.years[0]);data=await window.music.historySummary(year)}
 if(token!==request)return;$('#history-import').hidden=!data.years.length;const select=$('#history-year');const weekly=year==='week';
 const placeholder=new Option('Year','week');
 placeholder.disabled=true;
 select.replaceChildren(...(weekly?[placeholder]:[]),...(data.years.length===1?[]:[new Option('All time','all')]),...data.years.map(y=>new Option(y,y)));if(!data.years.length)year='all';select.value=year;const updated=$('#history-updated');const imported=data.lastImportedAt?new Date(data.lastImportedAt).toLocaleString(undefined,{month:'long',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'}):null;const through=data.historyThrough?new Date(data.historyThrough+'T12:00:00').toLocaleDateString(undefined,{month:'long',day:'numeric',year:'numeric'}):null;updated.textContent=[imported?'Last updated · '+imported:'',through?'Listening history through '+through:''].filter(Boolean).join(' · ');$('#settings-history-updated').textContent=updated.textContent;document.querySelector('.history-toolbar').hidden=!data.years.length;const t=data.totals,root=$('#history-content');const wasOpen=root.querySelector('details')?.open;const previousHeights=entering?[]:Array.from(root.querySelectorAll('.history-bar'),bar=>bar.getBoundingClientRect().height);const animatedBars=[];root.replaceChildren();$('#history-range').textContent=t.first?new Date(t.first+'T12:00:00').toLocaleDateString(undefined,{month:'short',year:'numeric'})+' — '+new Date(t.last+'T12:00:00').toLocaleDateString(undefined,{month:'short',year:'numeric'}):'';if(weekly&&t.last){
  const end=new Date(t.last+'T12:00:00'),start=new Date(end);
  start.setDate(end.getDate()-6);
  const fmt={month:'short',day:'numeric',year:'numeric'};
  $('#history-range').textContent=start.toLocaleDateString(undefined,fmt)+' — '+end.toLocaleDateString(undefined,fmt);
 }
 $('#history-message').textContent='';if(!t.events){const empty=el('section','history-empty history-import-empty');empty.append(el('h2','','Your listening archive'),el('p','',data.years.length?'No listening events in this period. Choose another year to explore.':'Add your Spotify extended streaming history in Settings to see your artists, albums, and listening patterns.'));if(!data.years.length){const add=el('button','primary','Add your Spotify history ↗');add.type='button';add.onclick=openImportSettings;empty.append(add);}root.append(empty);return true;}const hero=el('section','history-hero');const intro=el('div','history-hero-copy');intro.append(el('span','eyebrow',weekly?'Latest imported week':year==='all'?'All time':year),el('h2','',quantity(t.plays,'play')),el('p','',$('#history-range').textContent));hero.append(intro);root.append(hero);const stats=el('section','history-stats');for(const [value,label] of [[hours(t.ms),'Hours'],[num(t.artists),'Artists'],[num(t.days),'Listening days'],[num(t.ms/60000),'Minutes']]){const s=el('div');s.append(el('strong','',value),el('span','',label));stats.append(s);}root.append(stats);
 const chart=el('section','history-chart'),heading=el('div','history-section-heading');heading.append(el('h2','',weekly?'Day by day':year==='all'?'Through the years':'Month by month'),el('span','','Plays'));chart.append(heading);const bars=el('div','history-bars');const series=weekly?Array.from({length:7},(_,i)=>{
  const day=new Date(t.last+'T12:00:00Z');day.setUTCDate(day.getUTCDate()-6+i);
  const period=day.toISOString().slice(0,10);
  return data.trend.find(b=>b.period===period)||{period,plays:0};
 }):year==='all'?data.trend:Array.from({length:12},(_,i)=>{const period=year+'-'+String(i+1).padStart(2,'0');return data.trend.find(t=>t.period===period)||{period,plays:0};});const max=Math.max(1,...series.map(t=>t.plays));for(const [index,b] of series.entries()){const column=el('div','history-column'),bar=el('div','history-bar');const height=Math.max(b.plays?2:0,b.plays/max*140);bar.style.height=height+'px';animatedBars.push({bar,from:previousHeights[index]??0,height});bar.title=b.period+' · '+quantity(b.plays,'play');bar.setAttribute('aria-label',bar.title);bar.setAttribute('role','img');
 column.tabIndex=0;
 const detail=heading.lastElementChild;
 const description=bar.title+(b.ms?' · '+num(b.ms/60000)+' min':'');
 column.setAttribute('aria-label',description);
 column.onmouseenter=column.onfocus=()=>detail.textContent=description;
 column.onmouseleave=column.onblur=()=>detail.textContent='Plays';
 column.append(el('small','history-bar-value',num(b.plays)),bar,el('span','',weekly?new Date(b.period+'T12:00:00').toLocaleDateString(undefined,{weekday:'short'}):year==='all'?b.period:new Date(b.period+'-15T12:00:00').toLocaleDateString(undefined,{month:'short'})));bars.append(column);}chart.append(bars);root.append(chart);const columns=el('div','history-rankings');columns.append(ranking('Your albums',data.albums,'albums'),ranking('Your artists',data.artists,'artists'),ranking('On repeat',data.tracks,'tracks'));if(data.mostPlayed.length){
  const records=ranking('Most played records',data.mostPlayed,'albums',true);
  records.classList.add('most-played');root.append(records);
 }
 const more=el('details','history-details');
 more.open=!!wasOpen||!data.mostPlayed.length;
 more.append(el('summary','','Rankings by listening time'),columns);
 root.append(more);if(entering&&!$('#history-page').hidden)window.scrollTo({top:0,behavior:'instant'});if(!reducedMotion.matches&&!$('#history-page').hidden){const timing={duration:entering?420:300,easing:'cubic-bezier(.22,.61,.36,1)'};
  for(const {bar,from,height} of animatedBars){
   if(!height)continue;
   bar.animate([{transformOrigin:'bottom',transform:'scaleY('+from/height+')'},{transformOrigin:'bottom',transform:'scaleY(1)'}],timing);
   bar.previousElementSibling.animate([{transform:'translateY('+(height-from)+'px)'},{transform:'translateY(0)'}],timing);
  }
 }
 return true;}catch(e){if(token===request)$('#history-message').textContent=window.musicFeedback.message(e,'history-load');return false;}finally{ready()}}
 $('#nav-history').onclick=()=>{showPage('history');load(true);};$('#history-year').onchange=()=>{$('#latest-week').setAttribute('aria-pressed','false');load()};
 $('#latest-week').onclick=()=>{
  const week=$('#latest-week'),on=week.getAttribute('aria-pressed')==='true';
  week.setAttribute('aria-pressed',String(!on));
  if(on)$('#history-year').value='all';
  load();
 };
 let staged=null,importing=false,dragDepth=0;const drop=$('#history-drop'),selection=$('#history-selection'),message=$('#history-drop-message');
 function clearSelection(){staged=null;$('#history-files').replaceChildren();selection.hidden=true;}
 function showSelection(value){if(!value)return;$('#history-import-progress').hidden=true;staged=value;$('#history-files').replaceChildren(...value.files.map(file=>{const li=el('li','',file.name+' · '+fileSize(file.size));li.title=file.name;return li;}));selection.hidden=false;message.textContent='Ready to import '+value.files.length+' file'+(value.files.length===1?'':'s')+'. Existing listens will be skipped.';}
 async function choose(){if(importing)return;message.textContent='';try{if(!window.music.pickHistory)throw Error('No handler registered');showSelection(await window.music.pickHistory());}catch(e){message.textContent=window.musicFeedback.message(e,'history-import');}}
 async function stageFiles(files){if(importing||!files.length)return;message.textContent='';try{if(!window.music.stageHistoryFiles)throw Error('No handler registered');showSelection(await window.music.stageHistoryFiles(Array.from(files)));}catch(e){message.textContent=/Choose Spotify|between 1|smaller than|changed|again/.test(e.message)?e.message:window.musicFeedback.message(e,'history-import');}}
 function openImportSettings(){showPage('settings');window.showPreference?.('Library');drop.scrollIntoView({block:'center',behavior:reducedMotion.matches?'instant':'smooth'});drop.focus({preventScroll:true});}$('#history-import').onclick=openImportSettings;$('#history-choose').onclick=choose;$('#history-clear').onclick=()=>{clearSelection();message.textContent='';};
 const hasFiles=e=>Array.from(e.dataTransfer?.types||[]).includes('Files');
 drop.addEventListener('dragenter',e=>{if(!hasFiles(e))return;e.preventDefault();dragDepth++;if(!importing)drop.classList.add('drop-active');});drop.addEventListener('dragover',e=>{if(!hasFiles(e))return;e.preventDefault();e.dataTransfer.dropEffect=importing?'none':'copy';});drop.addEventListener('dragleave',()=>{if(--dragDepth<=0){dragDepth=0;drop.classList.remove('drop-active');}});drop.addEventListener('drop',e=>{e.preventDefault();dragDepth=0;drop.classList.remove('drop-active');stageFiles(e.dataTransfer.files);});
 document.addEventListener('dragover',e=>{if(hasFiles(e))e.preventDefault();});document.addEventListener('drop',e=>{if(hasFiles(e))e.preventDefault();});
 window.music.onHistoryProgress?.(value=>{if(!importing)return;$('#history-import-status').textContent=value.phase==='reading'?'Reading file '+(value.fileIndex+1)+' of '+value.totalFiles+'…':'Processing '+num(value.processed)+' listening events…';});
 $('#history-commit').onclick=async()=>{if(!staged||importing)return;importing=true;message.textContent='';$('#history-message').textContent='';drop.setAttribute('aria-busy','true');const progress=$('#history-import-progress');progress.hidden=false;progress.querySelector('progress').removeAttribute('value');$('#history-import-status').textContent='Preparing your listening history…';for(const id of ['history-import','history-choose','history-commit','history-clear'])$('#'+id).disabled=true;
 try{const result=await window.music.commitHistory(staged.token);clearSelection();const loaded=await load();progress.querySelector('progress').value=1;if(!loaded)message.textContent='History imported, but the view couldn’t refresh. Reopen Listening History to try again.';else if(!result.added&&!result.duplicates)message.textContent='No extended listening events were found. Choose your Spotify extended streaming history download.';else message.textContent=num(result.added)+' new listen'+(result.added===1?'':'s')+' added · '+num(result.duplicates)+' already imported'+(result.ignored?' · '+num(result.ignored)+' non-music or invalid events skipped':'');$('#history-import-status').textContent='Import complete.';}
 catch(e){progress.hidden=true;message.textContent=/changed|again|already running/.test(e.message)?e.message:window.musicFeedback.message(e,'history-import');}
 finally{importing=false;drop.removeAttribute('aria-busy');for(const id of ['history-import','history-choose','history-commit','history-clear'])$('#'+id).disabled=false;}
 };
})();
