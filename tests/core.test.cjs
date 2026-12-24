const test=require('node:test'),assert=require('node:assert/strict');
test('automatic matching requires an unambiguous album and exact artist credit',()=>{
 const {bestMatch}=require('../catalog.cjs');
 const single={id:'single',album:'Purple Rain',artist:'Prince',kind:'Single'};
 const album={id:'album',album:'Purple Rain',artist:'Prince & The Revolution',kind:'Album'};
 assert.equal(bestMatch([single,album],album.album,single.artist),null);
 assert.equal(bestMatch([single,album],album.album,album.artist),album);
 assert.equal(bestMatch([album,{...album,id:'other'}],album.album,album.artist),null);
});
test('music filter rejects browsers and retains paused music',()=>{const m=require('../mac-playback.cjs'),music={bundleIdentifier:'com.spotify.client',title:'Trial',playing:false};assert.equal(m.normalize({bundleIdentifier:'com.google.Chrome',title:'Video'}).item,null);assert.equal(m.chooseMusic({bundleIdentifier:'com.google.Chrome'},[music]),music);});
test('lyric times support repeated lines and offsets',()=>{const m=require('../lyric-timing.js'),rows=m.parse('[offset:-100]\n[00:01.20][00:03.456]Trial');assert.equal(rows[0].time,1100);assert.equal(rows[1].time,3356);assert.equal(m.indexAt(rows,2000),0);});

test('album hearts preserve remasters, symbols and explicit removals',()=>{
 const {favoriteKey,titles}=require('../album-favorites.js')
 const album={id:7,tracks:['First (2011 Remaster)','Second','♡','∞'].map(title=>({title})),albumFavoriteOverrides:{'|':true,first:true,second:false,[favoriteKey('∞')]:true}}
 assert.deepEqual(titles(album,[{albumId:7,title:'Second',tier:'favorite'}]),['First (2011 Remaster)','∞'])
 assert.equal(favoriteKey('First (2011 Remaster)'),favoriteKey('First'))
 assert.notEqual(favoriteKey('♡'),favoriteKey('∞'))
})

require('./lyrics-reopen.test.cjs')
