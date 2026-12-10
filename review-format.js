// A deliberately small emphasis format. User text is never interpreted as HTML.
(function(root){
 function tokens(text,format='plain',depth=0){text=String(text||'');if(format!=='markdown'||depth>8)return [{type:'text',text}];const out=[],pattern=/\*\*([^\n]+?)\*\*|_([^\n]+?)_/g;let end=0;for(const m of text.matchAll(pattern)){if(m.index>end)out.push({type:'text',text:text.slice(end,m.index)});out.push({type:m[1]!==undefined?'strong':'em',children:tokens(m[1]??m[2],format,depth+1)});end=m.index+m[0].length;}if(end<text.length)out.push({type:'text',text:text.slice(end)});return out;}
 function plainText(text,format){const flatten=nodes=>nodes.map(n=>n.type==='text'?n.text:flatten(n.children)).join('');return flatten(tokens(text,format));}
 function render(target,text,format){const build=nodes=>nodes.map(n=>{if(n.type==='text')return document.createTextNode(n.text);const e=document.createElement(n.type);e.append(...build(n.children));return e;});target.replaceChildren(...build(tokens(text,format)));}
 const api={tokens,plainText,render};if(typeof module==='object'&&module.exports)module.exports=api;else root.musicReviewFormat=api;
})(globalThis);
