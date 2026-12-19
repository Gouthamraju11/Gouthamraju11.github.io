/* Progressive enhancement for the project gallery and career explorer. */
(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const filterGroup = document.querySelector('.work-filters');
  const cards = [...document.querySelectorAll('.project-card[data-category]')];
  const careerGroup = document.querySelector('.career-tabs');
  const careers = [...document.querySelectorAll('.experience-card')];
  const status = document.getElementById('project-status');
  const activeAnimations = new WeakMap();

  function reveal(element, pointerInitiated) {
    activeAnimations.get(element)?.cancel();
    if (!pointerInitiated || motion.matches || !element.animate) return;
    const animation = element.animate(
      [{opacity:.65,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],
      {duration:180,easing:'cubic-bezier(.23,1,.32,1)'}
    );
    activeAnimations.set(element,animation);
  }

  if (filterGroup && cards.length) {
    const filters = [...filterGroup.querySelectorAll('[data-filter]')];
    filterGroup.hidden = false;
    filters.forEach(button => button.addEventListener('click', event => {
      const key = button.dataset.filter;
      let count = 0;
      filters.forEach(item => item.setAttribute('aria-pressed',String(item===button)));
      cards.forEach(card => {
        const match = key==='all' || card.dataset.category.split(' ').includes(key);
        const wasHidden=card.hidden;
        activeAnimations.get(card)?.cancel();
        card.hidden=!match;
        if(match) {
          count++;
          if(wasHidden) reveal(card,event.detail>0);
        }
      });
      status.textContent=count+' project'+(count===1?'':'s')+' shown';
    }));
  }

  if (careerGroup && careers.length) {
    const tabs=[...careerGroup.querySelectorAll('[data-career]')];
    function selectCareer(index,pointerInitiated=false) {
      tabs.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
      careers.forEach((card,i)=>{
        activeAnimations.get(card)?.cancel();
        card.hidden=i!==index;
        if(i===index) reveal(card,pointerInitiated);
      });
    }
    tabs.forEach((button,i)=>{
      careers[i].id='career-'+i;
      button.setAttribute('aria-controls',careers[i].id);
      button.addEventListener('click',event=>selectCareer(i,event.detail>0));
    });
    careerGroup.hidden=false;
    selectCareer(0);
  }

  const links=[...document.querySelectorAll('.nav__link[href^="#"]')];
  if ('IntersectionObserver' in window) {
    const sections=[...document.querySelectorAll('main section[id]')];
    const observer=new IntersectionObserver(entries=>{
      const current=entries.filter(entry=>entry.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];
      if(!current) return;
      const id=current.target.id==='education' ? 'research' : current.target.id;
      links.forEach(link=>{
        const active=link.hash==='#'+id;
        link.classList.toggle('is-active',active);
        if(active) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      });
    },{rootMargin:'-20% 0px -55% 0px',threshold:0});
    sections.forEach(section=>observer.observe(section));
  }
})();
