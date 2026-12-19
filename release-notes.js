(function(root){
 const release={version:'1.4.48',title:'Second Pressing',items:[
 ['Playback timeline','The scrubber holds your chosen position while the player catches up, with smoother progress during playback.'],
 ['Album matching','MusicBrainz matching now distinguishes albums from singles and compares song order across editions. Streaming editions may have different bonus tracks.'],
 ['Saved playback links','Matched album links stay on this Mac without expiring. Changes to the selected edition trigger a fresh lookup.'],
 ['Digital editions','Open a record to check MusicBrainz for streaming links, or match your cabinet in Playback settings. Your original edition stays intact.'],
 ['Album memory','In Playback settings, opt in to remember album links shared after a search. Spotify, Apple Music and Amazon Music each keep their own matches on this Mac.'],
 ['Return to a record','Pause or resume a matching album in your selected player. Apple Music and Amazon Music can also open albums from saved song links that include the album address.'],
 ['Spotify handoff','Return to Sonically when Spotify takes focus during direct playback.'],
 ['Back to Sonically','Start the requested recording in Spotify search to return to your journal automatically.'],
 ['Direct playback','Play matched songs directly. Unmatched Spotify tracks open search without a link prompt.'],
 ['Remember recordings','In Playback settings, choose whether to remember Spotify tracks on this Mac.'],
 ['Record Cabinet','Glass labels show ratings directly on album covers in Grid and Shelves.'],
 ['Performance','Faster album matching, lighter song browsing and fewer background checks.'],
 ['Rosewater','A richer pink background, plum text and deeper raspberry accents.']
 ]};
 if(typeof module==='object'&&module.exports)module.exports=release;else root.musicReleaseNotes=release;
})(typeof window==='object'?window:globalThis);
