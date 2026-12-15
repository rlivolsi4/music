(function(root){
 function parse(text){const rows=[],source=String(text||'').slice(0,100000);const offset=Number(source.match(/\[offset:\s*(-?\d+)\]/i)?.[1]||0);for(const line of source.split(/\r?\n/)){const tags=[...line.matchAll(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];if(!tags.length)continue;const copy=line.replace(/\[[^\]]*\]/g,'').trim();for(const tag of tags){if(Number(tag[2])>=60)continue;const time=Number(tag[1])*60000+Number(tag[2])*1000+Number((tag[3]||'').padEnd(3,'0'))+offset;rows.push({time:Math.max(0,time),text:copy});}}return rows.sort((a,b)=>a.time-b.time).slice(0,10000);}
 function indexAt(rows,time){let low=0,high=rows.length-1,found=-1;while(low<=high){const mid=(low+high)>>1;if(rows[mid].time<=time){found=mid;low=mid+1;}else high=mid-1;}return found;}
 const api={parse,indexAt};if(typeof module==='object'&&module.exports)module.exports=api;else root.sonicallyLyricTiming=api;
})(typeof window==='undefined'?globalThis:window);
