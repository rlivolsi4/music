// Library-backup validation only; does not authenticate or contact Spotify.
const validUri=value=>typeof value==='string'&&/^spotify:(album|track):[A-Za-z0-9]{22}$/.test(value);
function validate(value){if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length>50000||Object.entries(value).some(([k,v])=>k.length>1800||!validUri(v)||!['album','track'].includes(k.split('|')[0])||!v.startsWith('spotify:'+k.split('|')[0]+':')))throw Error('The saved Spotify recordings are invalid.');return value;}
module.exports={validUri,validate};
