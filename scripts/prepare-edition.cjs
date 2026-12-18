const fs=require('node:fs'),path=require('node:path');
function config(value){if(value!=='unified')throw Error('This public source builds the unified edition only.');return {edition:'unified',personal:true,spotifyApi:false,branding:'regular',name:'Sonically',storageName:'Sonically',bundleId:'com.sonically.desktop',dataDirectory:'sonically'};}

function prepare(root,destination,value){
 const edition=config(value),unified=value==='unified',plus=edition.branding==='plus';fs.mkdirSync(destination,{recursive:true});const brandRoot=path.join(root,'assets/sonically-brand/official'),brandAssets=path.join(destination,'assets');if(fs.existsSync(brandRoot)){fs.mkdirSync(brandAssets,{recursive:true});const primary=plus?'sonically-plus-inverted.png':'sonically-default.png',inverted=plus?'sonically-plus-default.png':'sonically-inverted.png';fs.copyFileSync(path.join(brandRoot,primary),path.join(brandAssets,'sonically-logo'+path.extname(primary)));fs.copyFileSync(path.join(brandRoot,inverted),path.join(brandAssets,'sonically-logo-inverted.png'));}for(const [from,to]of [[plus?'sonically-plus.png':'sonically-regular.png','musicbook-icon.png'],[plus?'sonically-plus.icns':'sonically-regular.icns','musicbook.icns']])fs.copyFileSync(path.join(root,'assets',from),path.join(brandAssets,to));const excluded=new Set(edition.personal?['public-review-room.js','review-session-model.js']:['mac-playback.cjs','spotify-player.cjs','spotify-matches.cjs','spotify-ui.js','persistent-player.js','room-review.js','listening-ui.js']);
 if(unified)for(const file of ['social.js','social.css','social-client.cjs','spotify-player.cjs','spotify-matches.cjs','spotify-ui.js','public-review-room.js','review-session-model.js'])excluded.add(file);
 if(edition.personal)fs.copyFileSync(path.join(root,'magnet.wav'),path.join(destination,'magnet.wav'));
 for(const file of excluded)fs.rmSync(path.join(destination,file),{force:true});
 for(const file of fs.readdirSync(root)){if(!/\.(?:js|cjs|css|html)$/.test(file)||!fs.statSync(path.join(root,file)).isFile()||excluded.has(file))continue;
  let text=fs.readFileSync(path.join(root,file),'utf8').replaceAll('MusicBook','Sonically').replaceAll('MUSICBOOK ·','SONICALLY ·').replaceAll('>MUSICBOOK<','>SONICALLY<');
  if(file==='index.html'){
   text=text.replace('>musicbook</div>','>Sonically</div>').replace('<title>Sonically</title>','<title>'+edition.name+'</title>');text=text.replace('<h1>Settings.</h1>','<h1>Settings.</h1><p class="settings-edition">'+(edition.personal?'Plus edition · Spotify playback controls':'Official Public edition · Opens music in your service')+'</p>');
   if(!edition.personal){
    text=text.replace(/<section\b[^>]*\bid="personal-spotify-settings"[^>]*>[\s\S]*?<\/section>/,'');
    text=text.replace(/<details><summary>Personal Spotify controls<\/summary>[\s\S]*?<\/details>/,'');
    for(const id of ['spotify-settings','spotify-matches'])text=text.replace(new RegExp('<dialog\\b[^>]*\\bid="'+id+'"[^>]*>[\\s\\S]*?<\\/dialog>'),'');
    text=text.replace(/<section\b[^>]*\bid="spotify-player"[^>]*>[\s\S]*?<\/section>/,'');
    text=text.replace('<script src="room-review.js"></script><script src="listening-ui.js"></script>','<script src="review-session-model.js"></script><script src="public-review-room.js"></script>');
    text=text.replace('<script src="spotify-ui.js"></script>','<script src="listening-links.js"></script>').replace('<script src="persistent-player.js"></script>','');
   }
  }
  if(file==='preload.cjs'){
   if(!text.includes("exposeInMainWorld('music',{edition:"))text=text.replace("exposeInMainWorld('music',{", "exposeInMainWorld('music',{edition:"+JSON.stringify(edition)+",");
   if(!edition.personal){for(const key of ['macPlaybackCurrent','macPlaybackControl','macPlaybackStop','spotifyResolve','setSpotifyRecording','spotifyConnection','connectSpotify','disconnectSpotify','spotifyCurrent','spotifyDevices','spotifyControl','spotifySearch','spotifyPlay','launchSpotify','spotifyDashboard'])text=text.replace(new RegExp(','+key+':[\\s\\S]*?(?=,[A-Za-z]+:|\\}\\);)'),'');
    text=text.replace("window.localStorage.getItem('musicbook.spotify-controls')==='on'",'false');}
  }
  if(unified){
   if(file==='main.cjs'){text=text.replace(" require('./social-client.cjs')({ipcMain});",'');const start=text.indexOf(" const spotifyPlayer=require('./spotify-player.cjs')");const end=text.indexOf("app.on('before-quit',()=>spotifyPlayer.dispose());",start);if(start>=0&&end>=0)text=text.slice(0,start)+text.slice(end+"app.on('before-quit',()=>spotifyPlayer.dispose());".length);}
   if(file==='preload.cjs'){for(const key of ['social','spotifyResolve','setSpotifyRecording','spotifyConnection','connectSpotify','disconnectSpotify','spotifyCurrent','spotifyDevices','spotifyControl','spotifySearch','spotifyPlay','launchSpotify','spotifyDashboard'])text=text.replace(new RegExp(','+key+':[\\s\\S]*?(?=,[A-Za-z]+:|\\}\\);)'),'');text=text.replace("window.localStorage.getItem('musicbook.spotify-controls')==='on'",'false');}
   if(file==='index.html'){text=text.replace('<span class="spotify-brand">SPOTIFY</span>','').replace('aria-label="Spotify playback"','aria-label="Music playback"').replace('aria-label="Previous Spotify track"','aria-label="Previous track"').replace('aria-label="Next Spotify track"','aria-label="Next track"').replace('aria-label="Play Spotify"','aria-label="Resume playback"').replace('<button id="spotify-current-change" type="button">Change recording…</button>','');text=text.replace('<script src="social.js"></script>','').replace('<link rel="stylesheet" href="social.css">','').replace('<script src="spotify-ui.js"></script>','<script src="mac-player-ui.js"></script>');text=text.replace(/<section\b[^>]*\bid="personal-spotify-settings"[^>]*>[\s\S]*?<\/section>/,'').replace(/<details><summary>Personal Spotify controls<\/summary>[\s\S]*?<\/details>/,'');for(const id of ['spotify-settings','spotify-matches'])text=text.replace(new RegExp('<dialog\\b[^>]*\\bid="'+id+'"[^>]*>[\\s\\S]*?<\\/dialog>'),'');text=text.replace(/<button[^>]*id="spotify-player-settings"[^>]*>[\s\S]*?<\/button>/,'');}
  }
  fs.writeFileSync(path.join(destination,file),text);
 }
 fs.writeFileSync(path.join(destination,'edition-config.cjs'),'module.exports='+JSON.stringify(edition)+';\n');
 fs.writeFileSync(path.join(destination,'edition.js'),'window.sonicallyEdition=Object.freeze('+JSON.stringify(edition)+');\n');
 if(edition.personal){const native=path.join(root,'native/mediaremote');if(!fs.existsSync(native))require('./build-mediaremote.cjs')(native);const target=path.join(destination,'native/mediaremote');fs.rmSync(target,{recursive:true,force:true});fs.cpSync(native,target,{recursive:true,verbatimSymlinks:true});}
 // Public and Personal never install updates from one another's feed.
 fs.writeFileSync(path.join(destination,'release-config.cjs'),'module.exports='+JSON.stringify({repository:null,automaticUpdates:false,tagPrefix:'sonically-v',edition:edition.edition,personal:edition.personal})+';\n');
 return edition;
}
module.exports={config,prepare};
