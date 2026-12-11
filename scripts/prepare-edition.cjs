const fs=require('node:fs'),path=require('node:path');
function config(value){if(value!=='public')throw Error('This repository contains Public Sonically only.');return {edition:'public',personal:false,name:'Sonically',bundleId:'com.sonically.desktop',dataDirectory:'sonically'};}
function prepare(root,destination,value){const edition=config(value);fs.mkdirSync(destination,{recursive:true});for(const file of fs.readdirSync(root)){if(/\.(?:js|cjs|css|html)$/.test(file)&&fs.statSync(path.join(root,file)).isFile())fs.copyFileSync(path.join(root,file),path.join(destination,file));}fs.cpSync(path.join(root,'assets'),path.join(destination,'assets'),{recursive:true});return edition;}
module.exports={config,prepare};
