(function(root){
 function parse(text){const rows=[],source=String(text||'').slice(0,100000);const offset=Number(source.match(/\[offset:\s*(-?\d+)\]/i)?.[1]||0);for(const line of source.split(/\r?\n/)){const tags=[...line.matchAll(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];if(!tags.length)continue;const copy=line.replace(/\[[^\]]*\]/g,'').trim();for(const tag of tags){if(Number(tag[2])>=60)continue;const time=Number(tag[1])*60000+Number(tag[2])*1000+Number((tag[3]||'').padEnd(3,'0'))+offset;rows.push({time:Math.max(0,time),text:copy});}}return rows.sort((a,b)=>a.time-b.time).slice(0,10000);}
 function indexAt(rows,time){let low=0,high=rows.length-1,found=-1;while(low<=high){const mid=(low+high)>>1;if(rows[mid].time<=time){found=mid;low=mid+1;}else high=mid-1;}return found;}
 const LEAD_MS=750;
 const norm=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
 const title=s=>norm(String(s||'').replace(/\s*[-–—]\s*(?:\d{4}\s+)?remaster(?:ed)?(?:\s+\d{4})?\s*$/i,'').replace(/\s*[([](?:\d{4}\s+)?remaster(?:ed)?(?:\s+\d{4})?[)\]]\s*$/i,''));
 function matches(state,target){const item=state?.item;if(!item||!target||state.lastKnown||title(item.title)!==title(target.title))return false;
 const artists=[item.artist,...(item.artists||[])].filter(Boolean);const primary=s=>norm(String(s).split(/\s+(?:and|feat\.?|featuring|with)\s+|\s*[&,]\s*/i)[0]);
 return artists.some(a=>norm(a)===norm(target.artist)||(primary(a)&&primary(a)===primary(target.artist)));
 }
 const api={parse,indexAt,matches,LEAD_MS};if(typeof module==='object'&&module.exports)module.exports=api;else root.sonicallyLyricTiming=api;
})(typeof window==='undefined'?globalThis:window);
