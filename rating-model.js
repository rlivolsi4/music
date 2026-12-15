// One model for saved scores, editing previews, labels and comparisons.
(function(root){
 const names=new Intl.Collator(undefined,{sensitivity:'base',numeric:true});
 const weights=Object.freeze([.30,.20,.20,.10,.20]);
 function overall(ratings){if(!Array.isArray(ratings)||ratings.length!==weights.length||ratings.some(v=>v!==null&&(typeof v!=='number'||!Number.isFinite(v)||v<0||v>10)))return null;return ratings.some(v=>v>0)?Number(ratings.reduce((sum,v,i)=>sum+(v??0)*weights[i],0).toFixed(10)):null;}
 function albumScore(album){return overall(album?.ratings);}
 function status(album){return albumScore(album)===null?'unrated':'rated';}
 function compare(a,b,ascending=false){const x=albumScore(a),y=albumScore(b);const name=()=>names.compare(String(a.album||''),String(b.album||''))||names.compare(String(a.artist||''),String(b.artist||''))||(Number(a.id)||0)-(Number(b.id)||0);if(x===null||y===null)return x===null&&y===null?name():x===null?1:-1;return (ascending?x-y:y-x)||name();}
 function position(album,collection){if(albumScore(album)===null)return null;let rank=1;for(const other of collection)if(other.id!==album.id&&albumScore(other)!==null&&compare(other,album)<=0)rank++;return rank;}
 const api=Object.freeze({weights,overall,albumScore,status,compare,position});if(typeof module==='object'&&module.exports)module.exports=api;else root.musicRatingModel=api;
})(globalThis);
