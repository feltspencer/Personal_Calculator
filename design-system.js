/* CalcLab 1.6 visual consistency helpers. Math and storage untouched. */
(()=>{'use strict';
  const brand=document.querySelector('#app>header .brand>span:not(.page-stage)');
  if(brand)brand.hidden=true;
  const footer=document.querySelector('#calculator .foot');
  const version=footer?.dataset.release;
  if(footer&&version)footer.textContent=`The Cow-culator · v${version}`;
  // Attach accessible operation names to icon-only keys and mark selected page.
  document.querySelectorAll('#drawer button[data-page]').forEach(b=>{
    b.setAttribute('aria-current',b.classList.contains('active')?'page':'false');
  });
  const setPage=window.openPage;
  if(typeof setPage==='function')window.openPage=function(id){const r=setPage(id);
    document.querySelectorAll('#drawer button[data-page]').forEach(b=>b.setAttribute('aria-current',b.dataset.page===id?'page':'false'));
    return r;};
  window.CalcLabRelease=Object.freeze({version,base:'1.17',name:'The Cow-culator',interface:'physical-instrument'});
})();
;(()=>{
 const $=id=>document.getElementById(id), host=$('globalSettingsHost'), panel=$('numberSettings');
 host.append(panel); $('cursorLeft').hidden=true;$('cursorRight').hidden=true;
 const angle=$('angle'); const angleSetting=document.createElement('button');angleSetting.type='button';
 function syncAngle(){angleSetting.textContent='Angle mode: '+(rad?'Radians':'Degrees')}
 angleSetting.onclick=()=>{angle.click();syncAngle()};host.prepend(angleSetting);
 const exact=panel.querySelector('.engine15-exact');if(exact){const calc=$('calculator');const button=document.createElement('button');button.textContent='Exact';button.onclick=()=>{openPage('settings');exact.open=true;$('exactCalculate').click()};calc.querySelector('.calc-tools').append(button)}
 const update=document.createElement('button');update.textContent='Check for app update';const status=document.createElement('p');status.setAttribute('role','status');update.onclick=async()=>{try{const r=await navigator.serviceWorker?.getRegistration();if(!r)throw Error('Service worker unavailable');await r.update();status.textContent='Update check complete.'}catch(e){status.textContent=e.message}};host.append(update,status);
 const about=document.createElement('p');about.textContent='The Cow-culator · v1.20';host.append(about);
 const groups={calculator:'calculator',history:'calculator',graph:'graph',functions:'graph',table:'graph',math:'math',matrix:'math',calculus:'math',ode:'math',statistics:'math',engineering:'engineering',settings:'settings'};
 const tabs=[...$('globalTabs').querySelectorAll('button')];const old=openPage;openPage=function(id){old(id);tabs.forEach(b=>{const active=b.dataset.root===groups[id];b.classList.toggle('active',active);b.setAttribute('aria-current',active?'page':'false')});syncAngle()};tabs.forEach(b=>b.onclick=()=>openPage(b.dataset.root));
 $('openSettings').onclick=()=>openPage('settings');syncAngle();tabs[0].classList.add('active');tabs[0].setAttribute('aria-current','page');
})();
