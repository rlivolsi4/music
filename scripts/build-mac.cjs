// Self-contained macOS bundles using Electron's documented manual packaging.
// Explicit source-only copies keep personal databases, backups and tools out.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),pkg=require('../package.json');
async function build(){
 if(process.platform!=='darwin')throw Error('Build the Mac application on macOS.');
 const arch=process.argv.find(a=>a.startsWith('--arch='))?.split('=')[1]||process.arch;if(!['arm64','x64'].includes(arch))throw Error('Use arm64 or x64.');
 const outArg=process.argv.find(a=>a.startsWith('--out='))?.slice(6),out=path.resolve(outArg||path.join(root,'dist'));
 const folder=path.join(out,'MusicBook-mac-'+arch),stage=fs.mkdtempSync(path.join(os.tmpdir(),'musicbook-build-')),bundle=path.join(stage,'MusicBook.app');
 if(fs.existsSync(folder))throw Error('Output already exists: '+folder+'. Choose a new output directory.');
 let electron=path.dirname(require.resolve('electron/package.json')),dist=path.join(electron,'dist'),temporary;
 const localArch=execFileSync('/usr/bin/lipo',['-archs',path.join(dist,'Electron.app/Contents/MacOS/Electron')],{encoding:'utf8'}).trim();
 if(!localArch.split(/\s+/).includes(arch==='x64'?'x86_64':arch)){
  const {downloadArtifact}=require('@electron/get'),{extract}=require('@electron-internal/extract-zip');temporary=fs.mkdtempSync(path.join(os.tmpdir(),'musicbook-electron-'));
  const zip=await downloadArtifact({version:require('electron/package.json').version,artifactName:'electron',platform:'darwin',arch});await extract(zip,{dir:temporary});dist=temporary;
 }
 try{
  fs.mkdirSync(folder,{recursive:true});execFileSync('/usr/bin/ditto',[path.join(dist,'Electron.app'),bundle]);
  const contents=path.join(bundle,'Contents'),resources=path.join(contents,'Resources'),app=path.join(resources,'app');fs.mkdirSync(app);
  for(const file of fs.readdirSync(root))if(/\.(?:js|cjs|css|html)$/.test(file)&&fs.statSync(path.join(root,file)).isFile())fs.copyFileSync(path.join(root,file),path.join(app,file));
  fs.mkdirSync(path.join(app,'assets'));for(const file of ['musicbook-icon.png','musicbook.icns'])fs.copyFileSync(path.join(root,'assets',file),path.join(app,'assets',file));
  fs.writeFileSync(path.join(app,'package.json'),JSON.stringify({name:'musicbook',productName:'MusicBook',version:pkg.version,description:pkg.description,main:'main.cjs',license:pkg.license},null,2));
  fs.copyFileSync(path.join(root,'assets/musicbook.icns'),path.join(resources,'musicbook.icns'));
  for(const file of ['LICENSE','LICENSES.chromium.html'])fs.copyFileSync(path.join(dist,file),path.join(resources,file));
  fs.rmSync(path.join(resources,'default_app.asar'),{force:true});
  const plist=path.join(contents,'Info.plist');function set(key,value,file=plist){try{execFileSync('/usr/libexec/PlistBuddy',['-c','Set :'+key+' '+value,file],{stdio:'pipe'});}catch{execFileSync('/usr/libexec/PlistBuddy',['-c','Add :'+key+' string '+value,file],{stdio:'pipe'});}}
  set('CFBundleName','MusicBook');set('CFBundleDisplayName','MusicBook');set('CFBundleIdentifier','com.musicbook.desktop');set('CFBundleShortVersionString',pkg.version);set('CFBundleVersion',pkg.version);set('CFBundleIconFile','musicbook.icns');set('CFBundleExecutable','MusicBook');
  fs.renameSync(path.join(contents,'MacOS/Electron'),path.join(contents,'MacOS/MusicBook'));
  for(const helper of fs.readdirSync(path.join(contents,'Frameworks')).filter(f=>/^Electron Helper.*\.app$/.test(f))){const file=path.join(contents,'Frameworks',helper,'Contents/Info.plist');set('CFBundleDisplayName',helper.replace('Electron','MusicBook').replace('.app',''),file);set('CFBundleName',helper.replace('Electron','MusicBook').replace('.app',''),file);}
  execFileSync('/usr/bin/xattr',['-cr',bundle]);
  execFileSync('/usr/bin/codesign',['--force','--deep','--sign','-','--preserve-metadata=entitlements',bundle],{stdio:'pipe'});
  execFileSync('/usr/bin/codesign',['--verify','--deep','--strict',bundle],{stdio:'pipe'});
  const zip=path.join(out,'MusicBook-'+pkg.version+'-mac-'+arch+'.zip');execFileSync('/usr/bin/ditto',['-c','-k','--sequesterRsrc','--keepParent',bundle,zip]);
  fs.writeFileSync(path.join(folder,'Read me.txt'),'MusicBook '+pkg.version+' — '+(arch==='arm64'?'Apple Silicon':'Intel')+' Mac\n\nDrag MusicBook.app into Applications, then open it. Node.js and Terminal are not needed.\n\nThis preview is locally signed, not Apple-notarized. macOS may ask you to allow it in System Settings > Privacy & Security after your first attempt to open it. Only allow a copy you trust.\n\nYour library is stored locally in ~/Library/Application Support/musicbook. No personal library is included. Existing MusicBook data on this Mac is reused.\n\nSettings > Backups contains Create backup and Restore backup. Spotify history is imported separately.\n\nShortcuts: Command-N adds an album; Command-F searches; Command-S saves the open editor; Escape closes the current layer with a prompt for unsaved edits.\n');
  console.log(JSON.stringify({zip,arch}));
 }finally{fs.rmSync(stage,{recursive:true,force:true});if(temporary)fs.rmSync(temporary,{recursive:true,force:true});}
}
build().catch(e=>{console.error(e.message);process.exitCode=1;});
