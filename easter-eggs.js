// Shared presentation and lifecycle for the listening room's little animations.
(()=>{
 const duration=5200;let active=null,timer;
 window.musicEasterEggs={duration,
  dismiss(){clearTimeout(timer);active?.remove();active=null;},
  create(id){clearTimeout(timer);active?.remove();const scene=document.createElement('div');scene.id=id;scene.className='music-easter-egg';scene.style.setProperty('--egg-duration',duration+'ms');scene.setAttribute('popover','manual');scene.setAttribute('aria-hidden','true');active=scene;return scene;},
  show(scene){document.body.append(scene);scene.showPopover();timer=setTimeout(()=>{scene.remove();if(active===scene)active=null;},duration+100);}
 };
})();
