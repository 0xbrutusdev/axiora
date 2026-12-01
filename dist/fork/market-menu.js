/* Keep the market picker above the chart, bounded to the viewport, and scrollable. */
(function(){
 'use strict';let frame=0;
 function position(){frame=0;const menu=document.querySelector('.ax-market-menu');if(!menu)return;const bar=menu.parentElement,button=bar.querySelector('button[aria-expanded]');if(!button)return;const top=button.offsetTop+button.offsetHeight+6,viewportTop=bar.getBoundingClientRect().top+top;menu.style.setProperty('--ax-menu-top',top+'px');menu.style.setProperty('--ax-menu-space',Math.max(120,window.innerHeight-viewportTop-24)+'px');menu.id='ax-market-menu';button.setAttribute('aria-controls',menu.id);}
 function schedule(){if(!frame)frame=requestAnimationFrame(position);}
 new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});window.addEventListener('resize',schedule);window.addEventListener('scroll',schedule,{passive:true,capture:true});
 document.addEventListener('keydown',event=>{if(event.key!=='Escape'||event.defaultPrevented)return;const menu=document.querySelector('.ax-market-menu');if(!menu)return;const button=menu.parentElement.querySelector('button[aria-expanded="true"]');if(button){event.preventDefault();button.click();button.focus();}});
 schedule();
})();
