/* CalcLab 1.6 visual consistency helpers. Math and storage untouched. */
(()=>{'use strict';
  const brand=document.querySelector('#app>header .brand>span:not(.page-stage)');
  if(brand)brand.textContent='MATH WORKSPACE';
  const footer=document.querySelector('#calculator .foot');
  if(footer)footer.textContent='CALCLAB 1.6 · ALGEBRAIC ENTRY';
  // Attach accessible operation names to icon-only keys and mark selected page.
  document.querySelectorAll('#drawer button[data-page]').forEach(b=>{
    b.setAttribute('aria-current',b.classList.contains('active')?'page':'false');
  });
  const setPage=window.openPage;
  if(typeof setPage==='function')window.openPage=function(id){const r=setPage(id);
    document.querySelectorAll('#drawer button[data-page]').forEach(b=>b.setAttribute('aria-current',b.dataset.page===id?'page':'false'));
    return r;};
  window.CalcLabRelease={version:'1.6',base:'1.5.1',interface:'physical-instrument'};
})();
