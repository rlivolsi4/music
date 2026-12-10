// One model for saved scores, editing previews, labels and comparisons.
(function(root){
 const weights=Object.freeze([.30,.20,.20,.10,.20]);
 function overall(ratings){if(!Array.isArray(ratings)||ratings.length!==weights.length||ratings.some(v=>v!==null&&(typeof v!=='number'||!Number.isFinite(v)||v<0||v>10)))return null;return ratings.some(v=>v>0)?Number(ratings.reduce((sum,v,i)=>sum+(v??0)*weights[i],0).toFixed(10)):null;}
 function albumScore(album){return overall(album?.ratings);}
 function status(album){return albumScore(album)===null?'unrated':'rated';}
 function compare(a,b,ascending=false){const x=albumScore(a),y=albumScore(b);const name=()=>String(a.album||'').localeCompare(String(b.album||''),undefined,{sensitivity:'base',numeric:true})||String(a.artist||'').localeCompare(String(b.artist||''),undefined,{sensitivity:'base',numeric:true})||(Number(a.id)||0)-(Number(b.id)||0);if(x===null||y===null)return x===null&&y===null?name():x===null?1:-1;return (ascending?x-y:y-x)||name();}
 function position(album,collection){if(albumScore(album)===null)return null;const ranked=[...collection.filter(a=>a.id!==album.id&&albumScore(a)!==null),album].sort((a,b)=>compare(a,b));return ranked.findIndex(a=>a===album)+1;}
 const api=Object.freeze({weights,overall,albumScore,status,compare,position});if(typeof module==='object'&&module.exports)module.exports=api;else root.musicRatingModel=api;
})(globalThis);
