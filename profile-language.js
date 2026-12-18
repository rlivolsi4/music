// Only used by the local profile editors. Keep the original spelling for display.
(function(root){
 const terms=[
  'fuck(?:s|ed|er|ers|ing|in|head|face|wit|off|boy|boys|tard)?','motherfuck(?:er|ers|ing|in)?',
  '(?:bull|horse|dip|bat|jack|dog|chicken)?shit(?:s|ty|ting|head|face|show|bag|ted)?',
  'bitch(?:es|ing|y|ass)?','assholes?','arseholes?','bastards?','dick(?:s|head|heads|wad|face)?',
  'cunt(?:s|y)?','puss(?:y|ies)','cock(?:s|sucker|suckers)?','whore(?:s)?','sluts?',
  'wank(?:er|ers|ing)?','twats?','bollocks','douche(?:bag)?s?','pricks?','piss(?:ed|ing|off)?',
  'fag(?:s|got|gots)?','nigg(?:a|as|er|ers)','kikes?','chinks?','retard(?:s|ed)?',
  'dildos?','blowjobs?','handjobs?','cum(?:shot|shots|ming)?','jizz','porn(?:o|ography)?','tits?','titties','ass','arse'
 ];
 const match=new RegExp('^(?:'+terms.join('|')+')$');
 const substitutions={'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','8':'b','@':'a','$':'s','!':'i','|':'i'};
 function blocked(value){
  const clean=value.normalize('NFKD').toLowerCase().replace(/[\p{M}\p{Cf}]/gu,'');
  const words=clean.match(/[\p{L}0134578@$!|]+/gu)||[];
  const bad=word=>match.test(word)||match.test(word.replace(/(.)\1{2,}/g,'$1$1'))||
   match.test(word.replace(/(.)\1+/g,'$1'));
  const mapped=words.map(word=>word.replace(/[0134578@$!|]/g,c=>substitutions[c]));
  for(let i=0;i<words.length;i++){
   if(bad(words[i].replace(/^[^a-z]+|[^a-z]+$/g,''))||bad(mapped[i])||
      bad(words[i].replace(/!+$/,'').replace(/[0134578@$!|]/g,c=>substitutions[c])))return true;
   // Separated letters and fragments, without joining adjacent ordinary words.
   if(mapped[i].length>3)continue;
   let joined=mapped[i];
   for(let j=i+1;j<words.length&&mapped[j].length<=3&&joined.length<16;j++){
    joined+=mapped[j];
    if((joined.length>=4||j-i>=2)&&bad(joined))return true;
   }
  }
  return false;
 }
 function guard(input){
  const feedback=document.createElement('span');
  feedback.className='profile-word-feedback';feedback.setAttribute('role','status');
  input.after(feedback);
  const message='Please choose different wording for your profile.';
  let previous=input.value,start=0,end=0;
  function remember(){previous=input.value;start=input.selectionStart;end=input.selectionEnd}
  function check(){
   if(!blocked(input.value)){feedback.textContent='';input.removeAttribute('aria-invalid');return true}
   feedback.textContent=message;input.setAttribute('aria-invalid','true');return false;
  }
  function update(event){
   if(event.isComposing)return;
   // Let people finish ordinary words like "assistant" and "title".
   if(event.inputType==='insertText' && event.data?.length===1 &&
      /(?:^|[^a-z])(?:ass|arse|tit|cum|dick|cock|prick|fag|twat|slut)$/i.test(input.value))return;
   if(!check() && !event.inputType?.startsWith('delete')){
    input.value=previous;input.setSelectionRange(start,end);
    if(!blocked(previous))input.removeAttribute('aria-invalid');
   }
   remember();
  }
  input.addEventListener('beforeinput',remember);
  input.addEventListener('compositionend',update);
  input.addEventListener('input',update);
  return ()=>{
   if(check())return true;
   const details=input.closest('details');if(details)details.open=true;
   input.focus();return false;
  };
 }
 if(typeof module==='object'&&module.exports)module.exports={blocked};
 else root.profileLanguage={guard};
})(globalThis);
