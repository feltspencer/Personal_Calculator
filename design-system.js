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
  window.CalcLabRelease=Object.freeze({version,base:'1.27',name:'The Cow-culator',interface:'physical-instrument'});
})();
;(()=>{
 const $=id=>document.getElementById(id), host=$('globalSettingsHost'), panel=$('numberSettings');
 host.append(panel); $('cursorLeft').hidden=true;$('cursorRight').hidden=true;
 const angle=$('angle'); const angleSetting=document.createElement('button');angleSetting.type='button';
 function syncAngle(){angleSetting.textContent='Angle mode: '+(rad?'Radians':'Degrees')}
 angleSetting.onclick=()=>{angle.click();syncAngle()};host.prepend(angleSetting);
 const exact=panel.querySelector('.engine15-exact');if(exact){const calc=$('calculator');const button=document.createElement('button');button.textContent='Exact';button.onclick=()=>{openPage('settings');exact.open=true;$('exactCalculate').click()};calc.querySelector('.calc-tools').append(button)}
 const update=document.createElement('button');update.textContent='Check for app update';const status=document.createElement('p');status.setAttribute('role','status');update.onclick=async()=>{try{const r=await navigator.serviceWorker?.getRegistration();if(!r)throw Error('Service worker unavailable');await r.update();status.textContent='Update check complete.'}catch(e){status.textContent=e.message}};host.append(update,status);
 const about=document.createElement('p');about.textContent='The Cow-culator · v1.29';host.append(about);
 const groups={calculator:'calculator',history:'calculator',graph:'graph',functions:'graph',table:'graph',math:'math',matrix:'math',calculus:'math',ode:'math',statistics:'math',engineering:'engineering',settings:'settings'};
 const tabs=[...$('globalTabs').querySelectorAll('button')];const old=openPage;openPage=function(id){old(id);tabs.forEach(b=>{const active=b.dataset.root===groups[id];b.classList.toggle('active',active);b.setAttribute('aria-current',active?'page':'false')});syncAngle()};tabs.forEach(b=>b.onclick=()=>openPage(b.dataset.root));
 $('openSettings').onclick=()=>openPage('settings');syncAngle();tabs[0].classList.add('active');tabs[0].setAttribute('aria-current','page');
})();

;(()=>{
 const $=id=>document.getElementById(id);
 const paths=['M5 3h14v18H5z M8 7h8 M8 11h1 M12 11h1 M16 11h1 M8 15h1 M12 15h1 M16 15h1','M3 3v18h18 M5 16l5-6 4 3 6-8','M19 4H6l7 8-7 8h13','M4 17L17 4l3 3L7 20z M10 11l2 2 M13 8l2 2','M4 6h16 M4 12h16 M4 18h16 M8 3v6 M16 9v6 M10 15v6'];
 $('globalTabs').querySelectorAll('button').forEach((b,i)=>{const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',paths[i]);svg.append(path);b.firstElementChild.replaceWith(svg)});
 const eng=$('engineering'), sections=[...eng.querySelectorAll(':scope > details')];
 sections.forEach(d=>{d.open=false;d.addEventListener('toggle',()=>{if(d.open)sections.forEach(other=>{if(other!==d)other.open=false})})});
 const unit=sections[0], complex=sections[1], output=$('engOutput');
 unit.querySelector('label').firstChild.textContent='Expression';
 const hint=unit.querySelector('.engine15-hint');const help=document.createElement('details');const title=document.createElement('summary');title.textContent='Examples & help';hint.before(help);help.append(title,hint);
 unit.append(output); output.textContent='Enter a quantity to convert.';
 // Keep the shared result beside the action that produced it.
 for(const [id,section] of [['convert',unit],['complexEval',complex]]){const b=$(id),old=b.onclick;b.onclick=function(e){section.append(output);old.call(this,e)}}
 const tools=document.createElement('details');tools.className='transfer-tools';const sum=document.createElement('summary');sum.textContent='Use expression in…';const panel=document.createElement('div');panel.className='transfer-panel';tools.append(sum,panel);$('calcMathTools').after(tools);
 const msg=document.createElement('div');msg.setAttribute('role','status');panel.append(msg);
 function add(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{try{fn();tools.open=false;msg.textContent=''}catch(e){msg.textContent=e.message}};panel.append(b)}
 function source(){const s=expr.trim();if(!s)throw Error('Enter an expression first.');const error=window.CalcLab17.lint(s);if(error)throw Error(error);return s}
 function save(){const s=source();let i=functionStore.findIndex(f=>f.expr===s);if(i>=0&&!functionStore[i].enabled){functionStore[i].enabled=true;saveFunctions()}if(i<0){i=functionStore.findIndex(f=>!f.expr.trim());if(i<0)throw Error('All function slots are occupied. Clear a slot first.');functionStore[i].expr=s;functionStore[i].enabled=true;saveFunctions()}return i}
 add('Graph expression',()=>{save();openPage('graph')});
 add('Table of values',()=>{save();openPage('table')});
 add('Calculus',()=>{const i=save();openPage('calculus');$('calcSelect').value=String(i);updateMathSource()});
 const back=document.createElement('button');back.type='button';back.textContent='Use in calculator';back.onclick=()=>{const s=$('calcFn').value;if(!s.trim())return;expr=s;window.CalcLabEditCursor.toEnd();persist();openPage('calculator')};$('calcFn').closest('label').after(back);
 // Do not highlight a destination if the function editor cancels navigation.
 const previous=openPage;openPage=function(id){const r=previous(id);const groups={calculator:'calculator',history:'calculator',graph:'graph',functions:'graph',table:'graph',math:'math',matrix:'math',calculus:'math',ode:'math',statistics:'math',engineering:'engineering',settings:'settings'};$('globalTabs').querySelectorAll('button').forEach(b=>{const active=b.dataset.root===groups[page];b.classList.toggle('active',active);b.setAttribute('aria-current',active?'page':'false')});return r};
})();
