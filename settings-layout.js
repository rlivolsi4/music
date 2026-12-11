// Keep section navigation inside Sonically rather than navigating the app window.
(()=>{
 const page=document.querySelector('#settings-page'),links=[...page.querySelectorAll('.settings-sections a')];
 for(const link of links)link.addEventListener('click',event=>{const section=document.querySelector(link.getAttribute('href'));if(!section)return;event.preventDefault();section.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});});
 let scheduled=false;function reflect(){scheduled=false;if(page.hidden)return;let current=links[0];for(const link of links){const section=document.querySelector(link.getAttribute('href'));if(section?.getBoundingClientRect().top<=180)current=link;}for(const link of links){if(link===current)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');}}
 window.addEventListener('scroll',()=>{if(!scheduled){scheduled=true;requestAnimationFrame(reflect);}},{passive:true});document.querySelector('#nav-settings').addEventListener('click',()=>requestAnimationFrame(reflect));reflect();
})();
