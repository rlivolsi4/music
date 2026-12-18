// Self-contained macOS bundles using Electron's documented manual packaging.
// Explicit source-only copies keep personal databases, backups and tools out.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),pkg=require('../package.json'),editions=require('./prepare-edition.cjs');
async function build(){
 if(process.platform!=='darwin')throw Error('Build the Mac application on macOS.');
 const arch=process.argv.find(a=>a.startsWith('--arch='))?.split('=')[1]||process.arch;if(!['arm64','x64'].includes(arch))throw Error('Use arm64 or x64.');
 const edition=editions.config(process.argv.find(a=>a.startsWith('--edition='))?.split('=')[1]||'unified'),name=edition.name;
 const outArg=process.argv.find(a=>a.startsWith('--out='))?.slice(6),out=path.resolve(outArg||path.join(root,'dist'));
 const folder=path.join(out,name+'-mac-'+arch),stage=fs.mkdtempSync(path.join(os.tmpdir(),'musicbook-build-')),bundle=path.join(stage,name+'.app');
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
  editions.prepare(root,app,edition.edition);
  fs.mkdirSync(path.join(app,'assets'),{recursive:true});
  fs.writeFileSync(path.join(app,'package.json'),JSON.stringify({name:edition.edition==='personal'?'sonically-personal':'sonically',productName:name,version:pkg.version,description:pkg.description,main:'main.cjs',license:pkg.license},null,2));
  const iconName='sonically-'+require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(app,'assets/musicbook.icns'))).digest('hex').slice(0,12)+'.icns';
  fs.copyFileSync(path.join(app,'assets/musicbook.icns'),path.join(resources,iconName));
  for(const file of ['LICENSE','LICENSES.chromium.html'])fs.copyFileSync(path.join(dist,file),path.join(resources,file));
  fs.rmSync(path.join(resources,'default_app.asar'),{force:true});
  const plist=path.join(contents,'Info.plist');function set(key,value,file=plist){try{execFileSync('/usr/libexec/PlistBuddy',['-c','Set :'+key+' '+value,file],{stdio:'pipe'});}catch{execFileSync('/usr/libexec/PlistBuddy',['-c','Add :'+key+' string '+value,file],{stdio:'pipe'});}}
  set('NSAppleEventsUsageDescription','Sonically controls playback in your music app when you use the player buttons.');set('CFBundleName',name);set('CFBundleDisplayName',name);set('CFBundleIdentifier',edition.bundleId);set('CFBundleShortVersionString',pkg.version);set('CFBundleVersion',pkg.version);set('CFBundleIconFile',iconName);set('CFBundleExecutable',name);
  fs.renameSync(path.join(contents,'MacOS/Electron'),path.join(contents,'MacOS',name));
  for(const helper of fs.readdirSync(path.join(contents,'Frameworks')).filter(f=>/^Electron Helper.*\.app$/.test(f))){const file=path.join(contents,'Frameworks',helper,'Contents/Info.plist');set('CFBundleDisplayName',helper.replace('Electron',name).replace('.app',''),file);set('CFBundleName',helper.replace('Electron',name).replace('.app',''),file);}
  execFileSync('/usr/bin/xattr',['-cr',bundle]);
  const signingIdentity=process.env.SONICALLY_SIGN_IDENTITY||'-';if(signingIdentity==='-')console.warn('Ad hoc signing: Keychain may ask again after updates. Configure SONICALLY_SIGN_IDENTITY for a stable signing identity.');
  execFileSync('/usr/bin/codesign',['--force','--deep','--sign',signingIdentity,'--preserve-metadata=entitlements',bundle],{stdio:'pipe'});
  execFileSync('/usr/bin/codesign',['--verify','--deep','--strict',bundle],{stdio:'pipe'});
  fs.utimesSync(bundle,new Date(),new Date());
  const zip=path.join(out,name.replaceAll(' ','-')+'-'+pkg.version+'-mac-'+arch+'.zip');execFileSync('/usr/bin/ditto',['-c','-k','--norsrc','--noextattr','--keepParent',bundle,zip]);
  fs.writeFileSync(path.join(folder,'Read me.txt'),name+' '+pkg.version+' — '+(arch==='arm64'?'Apple silicon':'Intel')+' Mac\n\nDrag '+name+'.app into Applications.\n\nThis beta is locally signed and not Apple-notarized.\n\nLibrary data: ~/Library/Application Support/'+edition.dataDirectory+'\nExisting Plus libraries remain separate; export a backup there and restore it here only if you want to replace this library. No personal library or Spotify credentials are included in this download.\n');
  console.log(JSON.stringify({zip,arch,edition:edition.edition,name}));
 }finally{fs.rmSync(stage,{recursive:true,force:true});if(temporary)fs.rmSync(temporary,{recursive:true,force:true});}
}
build().catch(e=>{console.error(e.message);process.exitCode=1;});
