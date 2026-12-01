(function(){
 'use strict';
 const header=document.querySelector('.docs-header');
 const sizeHeader=()=>document.documentElement.style.setProperty('--docs-header-height',header.offsetHeight+'px');
 sizeHeader();if('ResizeObserver' in window)new ResizeObserver(sizeHeader).observe(header);else window.addEventListener('resize',sizeHeader);
 const input=document.querySelector('#docs-search');
 const sections=[...document.querySelectorAll('.doc-section')];
 const links=[...document.querySelectorAll('[data-section]')];
 const status=document.querySelector('#docs-search-status');
 const sidebar=document.querySelector('.doc-sidebar');
 const toggle=document.querySelector('.doc-nav-toggle');
 function current(id){for(const link of links){if(link.dataset.section===id)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');}}
 function search(){
  const query=input.value.trim().toLocaleLowerCase();let count=0;
  for(const section of sections){const match=!query||section.textContent.toLocaleLowerCase().includes(query);section.hidden=!match;if(match)count++;for(const link of links.filter(a=>a.dataset.section===section.id))link.hidden=!match;}
  status.hidden=!query;status.textContent=count?`${count} matching section${count===1?'':'s'}`:'No sections found. Try options, pricing, fuel, or staking.';
  if(query){const first=sections.find(s=>!s.hidden);if(first)current(first.id);}
 }
 input.addEventListener('input',search);
 document.addEventListener('keydown',e=>{const editing=e.target instanceof HTMLElement&&(e.target.matches('input,textarea,select')||e.target.isContentEditable);if(e.key==='/'&&!editing&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!document.querySelector('dialog[open]')){e.preventDefault();input.focus();}if(e.key==='Escape'&&document.activeElement===input){input.value='';search();input.blur();}});
 toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')!=='true';toggle.setAttribute('aria-expanded',String(open));sidebar.toggleAttribute('data-open',open);});
 for(const a of document.querySelectorAll('a[href^="#"]'))a.addEventListener('click',()=>{if(input.value){input.value='';search();}const id=a.getAttribute('href').slice(1);current(id);if(window.matchMedia('(max-width:640px)').matches){sidebar.removeAttribute('data-open');toggle.setAttribute('aria-expanded','false');}});
 if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{if(input.value)return;const visible=entries.filter(e=>e.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top);if(visible[0])current(visible[0].target.id);},{rootMargin:'-5% 0px -65% 0px',threshold:0});for(const section of sections)observer.observe(section);}
})();
