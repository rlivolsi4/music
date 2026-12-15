// Visible branding is separate from Electron's legacy secure-storage name.
module.exports=function({Menu,edition}){
 if(process.platform!=='darwin')return;
 Menu.setApplicationMenu(Menu.buildFromTemplate([
  {label:edition.name,submenu:[{role:'about',label:'About '+edition.name},{type:'separator'},{role:'services'},{type:'separator'},{role:'hide',label:'Hide '+edition.name},{role:'hideOthers'},{role:'unhide'},{type:'separator'},{role:'quit',label:'Quit '+edition.name}]},
  {role:'fileMenu'},{role:'editMenu'},{role:'viewMenu'},{role:'windowMenu'}
 ]));
};
