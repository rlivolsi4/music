// Optional personal resonance lives beside the score, never inside its formula.
(()=>{
 const number=document.querySelector('#personal-connection'),slider=document.querySelector('#connection-slider');
 slider.addEventListener('input',()=>{number.value=slider.value;preview();});number.addEventListener('input',()=>{slider.value=number.value||0;});
 document.querySelector('#clear-connection').onclick=()=>{number.value='';slider.value=0;preview();number.focus();};
})();
