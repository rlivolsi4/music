(function(root){
 function message(error,context){
  const raw=String(error?.message||error||'');
  if(/No handler registered/i.test(raw))return 'Fully quit Sonically with Command-Q and reopen it to load this update.';
  if(context==='history-import'){
   if(/maxBuffer|buffer/i.test(raw))return 'That history ZIP is too large to read at once. Extract it and import the Streaming_History_Audio JSON files instead. Your existing history is unchanged.';
   if(/no extended audio|Spotify history JSON array/i.test(raw))return 'Choose your Spotify extended streaming history ZIP or its Streaming_History_Audio JSON files. Your existing history is unchanged.';
   if(/JSON|Unexpected token|unzip|zip|buffer|ENOENT|EACCES|EPERM/i.test(raw))return 'Couldn’t read that history file. Try a fresh Spotify extended streaming history download. Your existing history is unchanged.';
   return 'Couldn’t import listening history. Check the file is a Spotify extended streaming history ZIP or JSON and try again. Your existing history is unchanged.';
  }
  if(context==='history-load')return 'Couldn’t load listening history. Try selecting the year again, or reopen Sonically.';
  if(context==='catalog')return 'Couldn’t load that edition. Try it again or choose another. You can still enter tracks and artwork manually.';
  if(context==='backup')return 'Couldn’t save the backup. Try another folder with enough free space.';
  if(context==='export')return 'Couldn’t export the spreadsheet. Try saving it in another folder.';
  return raw.replace(/^Error invoking remote method [^:]+:\s*/,'').replace(/^Error:\s*/,'')||'Something went wrong. Please try again.';
 }
 if(typeof module==='object'&&module.exports)module.exports={message};else root.musicFeedback={message};
})(typeof window==='object'?window:globalThis);
