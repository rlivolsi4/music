// Validation for lyric excerpts saved by earlier versions.
 function validate(value){if(value===undefined)return;if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length>1000||Object.entries(value).some(([key,rows])=>key.length>500||!Array.isArray(rows)||rows.length>50||rows.some(r=>!r||typeof r.id!=='string'||r.id.length>100||typeof r.quote!=='string'||!r.quote.trim()||r.quote.length>1000||typeof r.note!=='string'||r.note.length>5000)))throw Error('Lyric notes need a short excerpt (up to 1,000 characters) and a note of up to 5,000 characters.');}

module.exports={validate};
