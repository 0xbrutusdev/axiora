(() => {
  const search=document.querySelector('#docs-search');
  const sidebar=[...document.querySelectorAll('.docs-sidebar [data-topic]')];
  const sections=[...document.querySelectorAll('main section[id]')];
  const text=new Map(sections.map(s=>[s.id,s.textContent.toLowerCase()]));
  const status=document.querySelector('#search-status');
  search.addEventListener('input',()=>{
    const query=search.value.trim().toLowerCase();
    let matches=0;
    for(const link of sidebar){link.hidden=!!query&&!text.get(link.dataset.topic)?.includes(query);if(!link.hidden)matches++;}
    status.textContent=query?(matches?`${matches} matching ${matches===1?'topic':'topics'}`:'No topics found. Try pricing, risk, or staking.'):'';
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='/'&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.target.matches('input,textarea,select,[contenteditable]')){
      event.preventDefault();document.querySelector('.docs-sidebar details').open=true;search.focus();
    }
    if(event.key==='Escape'&&document.activeElement===search){search.value='';search.dispatchEvent(new Event('input'));search.blur();}
  });
  const active=id=>{for(const link of document.querySelectorAll('[data-topic]')){if(link.dataset.topic===id)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');}};
  let pending=false;
  const update=()=>{pending=false;const offset=130;let current=sections[0];for(const section of sections){if(section.getBoundingClientRect().top<=offset)current=section;else break;}active(current.id);};
  window.addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(update);}},{passive:true});
  document.querySelectorAll('[data-topic]').forEach(link=>link.addEventListener('click',()=>{active(link.dataset.topic);if(matchMedia('(max-width:700px)').matches)document.querySelector('.docs-sidebar details').open=false;}));
  window.addEventListener('hashchange',()=>active(location.hash.slice(1)||'introduction'));
  if(matchMedia('(max-width:700px)').matches)document.querySelector('.docs-sidebar details').open=false;
  update();
})();
