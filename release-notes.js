(function(root){
 const release={version:'1.4.52',title:'Artist Editions',items:[
 ['Songs','Browse your favorite songs by artist. The top pick opens the page. Adjust scrolling motion in Appearance.'],
 ['Rank songs','Drag songs or use the arrow keys. Preview ties, move songs between collections and undo changes before saving.'],
 ['Listening Room','Hearts now save to the right track, including songs with symbol-only titles. Please reselect missing favorites from earlier builds.'],
 ['Record Cabinet','Compare two albums side by side and choose how many covers to show per row.'],
 ['Album Notes','See the total running time when every track has a duration.'],
 ['Performance','Track changes reuse the existing list. Songs skips unchanged refreshes and limits scroll effects to nearby artists.']
 ]};
 if(typeof module==='object'&&module.exports)module.exports=release;else root.musicReleaseNotes=release;
})(typeof window==='object'?window:globalThis);
